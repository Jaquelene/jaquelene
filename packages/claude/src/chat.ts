import type { SDKMessage, SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { Effect, Stream } from "effect";
import { ClaudeError, fromAssistantError } from "./error.ts";
import { openSession, type Session, type ToolServer } from "./session.ts";
import { type ClaudeOptions, findExecutable, hasPlan } from "./setup.ts";

const maxConversations = 20;
const toolNamePattern = /^mcp__(.+?)__(.+)$/;

export interface ChatMessage {
  readonly role: "user" | "assistant";
  readonly text: string;
}

export interface ChatRequest {
  readonly conversation: {
    readonly id: string;
    readonly seed: Effect.Effect<Pick<ChatRequest, "instructions" | "messages">>;
  } | null;
  readonly model: string;
  readonly effort: string | null;
  readonly instructions: string;
  readonly toolServer: ToolServer | null;
  readonly messages: ReadonlyArray<ChatMessage>;
}

export interface ChatUsage {
  readonly inputTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheWriteTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens: number;
  readonly cost: number | null;
}

export interface ToolCall {
  readonly id: string;
  readonly server: string;
  readonly tool: string;
  readonly arguments: string;
}

export type ChatEvent =
  | { readonly _tag: "Text"; readonly text: string }
  | { readonly _tag: "Thinking"; readonly text: string }
  | ({ readonly _tag: "ToolStarted" } & ToolCall)
  | ({
      readonly _tag: "ToolFinished";
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number;
    } & ToolCall)
  | { readonly _tag: "Usage"; readonly usage: ChatUsage };

interface Conversation {
  readonly session: Session;
  readonly instructions: string;
  readonly history: ReadonlyArray<ChatMessage>;
  readonly isOnPlan: boolean;
  readonly cost: number;
}

function isSameHistory(a: ReadonlyArray<ChatMessage>, b: ReadonlyArray<ChatMessage>) {
  return (
    a.length === b.length &&
    a.every((message, index) => message.role === b[index]?.role && message.text === b[index].text)
  );
}

function withHistory(instructions: string, history: ReadonlyArray<ChatMessage>) {
  if (history.length === 0) return instructions;
  const transcript = history.map(
    ({ role, text }) => `<message role="${role}">\n${text}\n</message>`,
  );
  return [instructions, "The conversation so far:", ...transcript].join("\n\n");
}

function readResult(content: unknown) {
  const text =
    typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((block) => (block?.type === "text" ? block.text : "")).join("")
        : "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toUsage({ usage }: SDKResultMessage, cost: number | null): ChatUsage {
  const cachedInputTokens = usage.cache_read_input_tokens;
  const cacheWriteTokens = usage.cache_creation_input_tokens;
  return {
    inputTokens: usage.input_tokens + cachedInputTokens + cacheWriteTokens,
    cachedInputTokens,
    cacheWriteTokens,
    outputTokens: usage.output_tokens,
    reasoningTokens: usage.output_tokens_details?.thinking_tokens ?? 0,
    cost,
  };
}

function failureOf(result: SDKResultMessage) {
  const detail = result.subtype === "success" ? result.result : result.errors.join("\n");
  const reason = result.terminal_reason === "prompt_too_long" ? "TooLong" : "Failed";
  return new ClaudeError({ reason, detail });
}

export function makeStreamChat(options: ClaudeOptions) {
  const conversations = new Map<string, Conversation>();

  const take = (id: string) => {
    const conversation = conversations.get(id);
    conversations.delete(id);
    return conversation;
  };

  const keep = (id: string, conversation: Conversation) =>
    Effect.suspend(() => {
      conversations.set(id, conversation);
      const [oldest] = conversations.keys();
      const evicted = conversations.size > maxConversations && oldest ? take(oldest) : undefined;
      return evicted ? evicted.session.close : Effect.void;
    });

  const open = (request: ChatRequest, history: ReadonlyArray<ChatMessage>) =>
    Effect.gen(function* () {
      const { conversation, instructions, toolServer } = request;
      const known = conversation && take(conversation.id);
      if (
        known?.instructions === instructions &&
        known.session.setup.toolServer?.url === toolServer?.url &&
        isSameHistory(known.history, history)
      ) {
        return known;
      }
      if (known) yield* known.session.close;
      const seed = conversation ? yield* conversation.seed : request;
      const session = openSession(options, yield* findExecutable(options), {
        instructions: withHistory(seed.instructions, seed.messages.slice(0, -1)),
        toolServer,
      });
      const account = yield* session.account.pipe(Effect.onError(() => session.close));
      const opened: Conversation = {
        session,
        instructions,
        history,
        isOnPlan: hasPlan(account),
        cost: 0,
      };
      return opened;
    });

  const close = Effect.suspend(() => {
    const kept = [...conversations.values()];
    conversations.clear();
    return Effect.forEach(kept, ({ session }) => session.close, { discard: true });
  });

  const streamChat = (request: ChatRequest): Stream.Stream<ChatEvent, ClaudeError> => {
    const prompt = request.messages.at(-1);
    if (prompt?.role !== "user") return Stream.fail(new ClaudeError({ reason: "Failed" }));
    const history = request.messages.slice(0, -1);

    return Stream.unwrap(
      Effect.gen(function* () {
        const { session, isOnPlan, cost } = yield* open(request, history);
        const started = new Map<string, { readonly call: ToolCall; readonly at: number }>();
        let reply = "";
        let total = cost;
        let isComplete = false;

        yield* Effect.addFinalizer(() =>
          isComplete && request.conversation
            ? keep(request.conversation.id, {
                session,
                instructions: request.instructions,
                history: [...request.messages, { role: "assistant", text: reply }],
                isOnPlan,
                cost: total,
              })
            : session.close,
        );

        const translate = (message: SDKMessage): Effect.Effect<ChatEvent[], ClaudeError> => {
          if ("parent_tool_use_id" in message && message.parent_tool_use_id !== null) {
            return Effect.succeed([]);
          }
          switch (message.type) {
            case "stream_event": {
              const { event } = message;
              if (event.type !== "content_block_delta") return Effect.succeed([]);
              if (event.delta.type === "text_delta") {
                reply += event.delta.text;
                return Effect.succeed([{ _tag: "Text", text: event.delta.text }]);
              }
              if (event.delta.type === "thinking_delta") {
                return Effect.succeed([{ _tag: "Thinking", text: event.delta.thinking }]);
              }
              return Effect.succeed([]);
            }
            case "assistant": {
              if (message.error) return Effect.fail(fromAssistantError(message.error));
              const events: ChatEvent[] = [];
              for (const block of message.message.content) {
                const name = block.type === "tool_use" ? toolNamePattern.exec(block.name) : null;
                if (block.type !== "tool_use" || !name) continue;
                const [, server = "", tool = ""] = name;
                const call = { id: block.id, server, tool, arguments: JSON.stringify(block.input) };
                started.set(block.id, { call, at: Date.now() });
                events.push({ _tag: "ToolStarted", ...call });
              }
              return Effect.succeed(events);
            }
            case "user": {
              const { content } = message.message;
              if (!Array.isArray(content)) return Effect.succeed([]);
              const events: ChatEvent[] = [];
              for (const block of content) {
                const known = block.type === "tool_result" && started.get(block.tool_use_id);
                if (block.type !== "tool_result" || !known) continue;
                events.push({
                  _tag: "ToolFinished",
                  ...known.call,
                  failed: block.is_error ?? false,
                  result: readResult(block.content),
                  tookMs: Date.now() - known.at,
                });
              }
              return Effect.succeed(events);
            }
            case "result": {
              if (message.is_error) return Effect.fail(failureOf(message));
              const turnCost = message.total_cost_usd - total;
              total = message.total_cost_usd;
              isComplete = true;
              return Effect.succeed([{ _tag: "Usage", usage: toUsage(message, turnCost) }]);
            }
            default:
              return Effect.succeed([]);
          }
        };

        return session
          .turn(prompt.text, request.model, request.effort)
          .pipe(Stream.mapEffect(translate), Stream.flattenIterable);
      }),
    );
  };

  return { streamChat, close };
}

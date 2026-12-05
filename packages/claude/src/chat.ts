import {
  deleteSession,
  getSessionInfo,
  type SDKMessage,
  type SDKResultMessage,
} from "@anthropic-ai/claude-agent-sdk";
import {
  type HarnessEvent,
  type HarnessMessage,
  type HarnessRequest,
  type HarnessUsage,
  makeConversations,
  type Resume,
  type ToolCall,
} from "@jaquelene/harness";
import { Effect, Option, Stream } from "effect";
import { cutSession } from "./cut.ts";
import { ClaudeError, fromAssistantError } from "./error.ts";
import { openSession, type Session, type SessionSetup } from "./session.ts";
import { type ClaudeOptions, findExecutable, hasPlan } from "./setup.ts";

const toolNamePattern = /^mcp__(.+?)__(.+)$/;

interface Conversation {
  readonly session: Session;
  readonly isOnPlan: boolean;
  readonly cost: number;
}

function withHistory(instructions: string, history: ReadonlyArray<HarnessMessage>) {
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

function toUsage({ usage }: SDKResultMessage, cost: number | null): HarnessUsage {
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
  const remove = (id: string) =>
    Effect.promise(() => deleteSession(id, { dir: options.cwd }).catch(() => {}));

  const conversations = makeConversations<Conversation>({
    idOf: ({ session }) => session.id(),
    close: ({ session }) => session.close,
    remove,
  });

  const open = (
    { toolServer, conversation }: HarnessRequest,
    setup: Pick<SessionSetup, "instructions" | "resume">,
  ) =>
    Effect.gen(function* () {
      const session = openSession(options, yield* findExecutable(options), {
        ...setup,
        toolServer,
        persists: conversation !== null,
      });
      const account = yield* session.account.pipe(Effect.onError(() => session.close));
      const opened: Conversation = { session, isOnPlan: hasPlan(account), cost: 0 };
      return opened;
    });

  const resume = (request: HarnessRequest, { session, drop }: Resume) =>
    Effect.gen(function* () {
      const saved = yield* Effect.promise(() => getSessionInfo(session, { dir: options.cwd }));
      if (!saved) return yield* new ClaudeError({ reason: "Failed" });
      const kept = drop === 0 ? session : yield* cutSession(options.cwd, session, drop);
      return yield* open(request, { instructions: request.instructions, resume: kept }).pipe(
        Effect.onError(() => (kept === session ? Effect.void : remove(kept))),
      );
    });

  const streamChat = (request: HarnessRequest): Stream.Stream<HarnessEvent, ClaudeError> => {
    const prompt = request.messages.at(-1);
    if (prompt?.role !== "user") return Stream.fail(new ClaudeError({ reason: "Failed" }));

    return Stream.unwrap(
      Effect.gen(function* () {
        const { session, isOnPlan, cost } = yield* conversations.open(request, {
          start: ({ instructions, history }) =>
            open(request, { instructions: withHistory(instructions, history) }),
          resume: (saved) => resume(request, saved),
        });
        const started = new Map<string, { readonly call: ToolCall; readonly at: number }>();
        let total = cost;
        let isComplete = false;

        yield* Effect.addFinalizer(() =>
          conversations.release(request, { session, isOnPlan, cost: total }, isComplete),
        );

        const translate = (message: SDKMessage): Effect.Effect<HarnessEvent[], ClaudeError> => {
          if ("parent_tool_use_id" in message && message.parent_tool_use_id !== null) {
            return Effect.succeed([]);
          }
          switch (message.type) {
            case "stream_event": {
              const { event } = message;
              if (event.type !== "content_block_delta") return Effect.succeed([]);
              if (event.delta.type === "text_delta") {
                return Effect.succeed([{ _tag: "Text", text: event.delta.text }]);
              }
              if (event.delta.type === "thinking_delta") {
                return Effect.succeed([{ _tag: "Thinking", text: event.delta.thinking }]);
              }
              return Effect.succeed([]);
            }
            case "assistant": {
              if (message.error) return Effect.fail(fromAssistantError(message.error));
              const events: HarnessEvent[] = [];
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
              const events: HarnessEvent[] = [];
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
              const events: HarnessEvent[] = [{ _tag: "Usage", usage: toUsage(message, turnCost) }];
              if (request.conversation) events.push({ _tag: "Saved", session: message.session_id });
              return Effect.map(Effect.option(session.contextWindow), (window) =>
                Option.isSome(window)
                  ? [...events, { _tag: "ContextWindow", tokens: window.value }]
                  : events,
              );
            }
            default:
              return Effect.succeed([]);
          }
        };

        return session
          .turn(prompt, request.model, request.effort)
          .pipe(Stream.mapEffect(translate), Stream.flattenIterable);
      }),
    );
  };

  return { streamChat, forget: conversations.forget, close: conversations.closeAll };
}

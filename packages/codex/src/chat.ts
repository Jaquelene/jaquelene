import { type ChatRequest, makeConversations } from "@jaquelene/harness";
import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { closeConversation, type Conversation, startConversation } from "./conversations.ts";
import { CodexError, fromTurnError } from "./error.ts";
import type { FinishedToolCall, StartedToolCall } from "./protocol.ts";
import { interruptTurn, startTurn, threadEvents } from "./threads.ts";
import { type ChatUsage, subtract } from "./usage.ts";

export type ChatEvent =
  | { readonly _tag: "Text"; readonly text: string }
  | { readonly _tag: "Thinking"; readonly text: string }
  | ({ readonly _tag: "ToolStarted" } & ToolCall)
  | ({
      readonly _tag: "ToolFinished";
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    } & ToolCall)
  | { readonly _tag: "Usage"; readonly usage: ChatUsage };

export interface ToolCall {
  readonly id: string;
  readonly server: string;
  readonly tool: string;
  readonly arguments: string;
}

function toToolCall({ id, server, tool, arguments: input }: StartedToolCall): ToolCall {
  return { id, server, tool, arguments: JSON.stringify(input ?? {}) };
}

function readResult(result: FinishedToolCall["result"]) {
  if (!result) return null;
  if (result.structuredContent !== undefined) return result.structuredContent;
  const [first] = result.content;
  const text = typeof first === "object" && first !== null && "text" in first ? first.text : null;
  if (typeof text !== "string") return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toStep(event: ServerEvent): Effect.Effect<ChatEvent | "Done" | null, CodexError> {
  switch (event._tag) {
    case "item/agentMessage/delta":
      return Effect.succeed({ _tag: "Text", text: event.delta });
    case "item/reasoning/summaryTextDelta":
      return Effect.succeed({ _tag: "Thinking", text: event.delta });
    case "item/started":
      if (event.item.type !== "mcpToolCall") return Effect.succeed(null);
      return Effect.succeed({ _tag: "ToolStarted", ...toToolCall(event.item) });
    case "item/completed": {
      if (event.item.type !== "mcpToolCall") return Effect.succeed(null);
      const { status, durationMs, result } = event.item;
      return Effect.succeed({
        _tag: "ToolFinished",
        ...toToolCall(event.item),
        failed: status !== "completed",
        result: readResult(result),
        tookMs: durationMs ?? null,
      });
    }
    case "thread/tokenUsage/updated": {
      const { total } = event.tokenUsage;
      return Effect.succeed({
        _tag: "Usage",
        usage: {
          inputTokens: total.inputTokens,
          cachedInputTokens: total.cachedInputTokens,
          cacheWriteTokens: total.cacheWriteInputTokens,
          outputTokens: total.outputTokens,
          reasoningTokens: total.reasoningOutputTokens,
        },
      });
    }
    case "error":
      return event.willRetry ? Effect.succeed(null) : Effect.fail(fromTurnError(event.error));
    case "turn/completed": {
      const { status, error } = event.turn;
      if (status === "completed") return Effect.succeed("Done");
      return Effect.fail(error ? fromTurnError(error) : new CodexError({ reason: "Failed" }));
    }
    case "Closed":
      return Effect.fail(new CodexError({ reason: "Stopped" }));
  }
}

export function makeStreamChat() {
  const conversations = makeConversations<Conversation>(closeConversation);

  return (connection: Connection, request: ChatRequest): Stream.Stream<ChatEvent, CodexError> => {
    const prompt = request.messages.at(-1);
    if (prompt?.role !== "user") return Stream.fail(new CodexError({ reason: "Failed" }));

    return Stream.unwrap(
      Effect.gen(function* () {
        const subscription = yield* connection.subscribe;
        const opened = yield* conversations.open(
          request,
          (opening) => startConversation(connection, request, opening),
          (kept) => kept.connection === connection,
        );
        const { threadId } = opened;
        let totals = opened.totals;
        let turnId: string | undefined;
        let reply = "";
        let outcome: "Running" | "Completed" | "Failed" = "Running";
        const settle = (result: typeof outcome) =>
          Effect.sync(() => {
            outcome = result;
          });

        yield* Effect.addFinalizer(() =>
          Effect.andThen(
            outcome === "Running" && turnId
              ? interruptTurn(connection, threadId, turnId)
              : Effect.void,
            conversations.release(
              request,
              { ...opened, totals },
              outcome === "Completed" ? reply : null,
            ),
          ),
        );

        turnId = yield* startTurn(connection, threadId, {
          model: request.model,
          text: prompt.text,
          images: prompt.images,
          effort: request.effort,
          summary: "auto",
        });

        return threadEvents(subscription, threadId).pipe(
          Stream.mapEffect((event) =>
            toStep(event).pipe(
              Effect.map((step) => {
                if (step === "Done" || step?._tag !== "Usage") return step;
                totals = step.usage;
                return { _tag: "Usage", usage: subtract(step.usage, opened.totals) } as const;
              }),
              Effect.tap((step) => {
                if (step === "Done") return settle("Completed");
                if (step?._tag === "Text") reply += step.text;
                return Effect.void;
              }),
              Effect.tapError(() => settle("Failed")),
            ),
          ),
          Stream.takeWhile((step) => step !== "Done"),
          Stream.filter((step) => step !== null),
        );
      }),
    );
  };
}

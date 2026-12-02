import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { CodexError, fromTurnError } from "./error.ts";

export interface ChatRequest {
  readonly model: string;
  readonly effort: string | null;
  readonly instructions: string;
  readonly prompt: string;
}

export interface ChatUsage {
  readonly inputTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheWriteTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens: number;
}

export type ChatEvent =
  | { readonly _tag: "Text"; readonly text: string }
  | { readonly _tag: "Thinking"; readonly text: string }
  | { readonly _tag: "Usage"; readonly usage: ChatUsage };

function toStep(event: ServerEvent): Effect.Effect<ChatEvent | "Done" | null, CodexError> {
  switch (event._tag) {
    case "item/agentMessage/delta":
      return Effect.succeed({ _tag: "Text", text: event.delta });
    case "item/reasoning/summaryTextDelta":
      return Effect.succeed({ _tag: "Thinking", text: event.delta });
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

export function streamChat(
  connection: Connection,
  { model, effort, instructions, prompt }: ChatRequest,
): Stream.Stream<ChatEvent, CodexError> {
  return Stream.unwrap(
    Effect.gen(function* () {
      const subscription = yield* connection.subscribe;
      const { thread } = yield* connection.request("thread/start", {
        model,
        cwd: connection.cwd,
        sandbox: "read-only",
        approvalPolicy: "never",
        baseInstructions: instructions,
        ephemeral: true,
      });
      const threadId = thread.id;
      yield* Effect.addFinalizer(() =>
        Effect.ignore(connection.request("thread/unsubscribe", { threadId })),
      );

      const { turn } = yield* connection.request("turn/start", {
        threadId,
        input: [{ type: "text", text: prompt, text_elements: [] }],
        effort,
        summary: "auto",
      });
      let isFinished = false;
      const finish = Effect.sync(() => {
        isFinished = true;
      });
      yield* Effect.addFinalizer(() =>
        isFinished
          ? Effect.void
          : Effect.ignore(connection.request("turn/interrupt", { threadId, turnId: turn.id })),
      );

      return Stream.fromSubscription(subscription).pipe(
        Stream.filter((event) => event._tag === "Closed" || event.threadId === threadId),
        Stream.mapEffect((event) =>
          toStep(event).pipe(
            Effect.tap((step) => (step === "Done" ? finish : Effect.void)),
            Effect.tapError(() => finish),
          ),
        ),
        Stream.takeWhile((step) => step !== "Done"),
        Stream.filter((step) => step !== null),
      );
    }),
  );
}

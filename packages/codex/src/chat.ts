import {
  type HarnessEvent,
  type HarnessRequest,
  makeConversations,
  type ToolCall,
} from "@jaquelene/harness";
import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import {
  closeConversation,
  type Conversation,
  resumeConversation,
  startConversation,
} from "./conversations.ts";
import { CodexError, fromTurnError } from "./error.ts";
import type { FinishedToolCall, StartedToolCall } from "./protocol.ts";
import { deleteThread, interruptTurn, startTurn, threadEvents } from "./threads.ts";
import { makeTurnUsage } from "./usage.ts";

function toToolCall({ id, server, tool, arguments: input }: StartedToolCall): ToolCall {
  return { id, server, tool, arguments: JSON.stringify(input ?? {}) };
}

function readResult(result: FinishedToolCall["result"]) {
  if (!result) return null;
  const { structuredContent } = result;
  if (structuredContent !== undefined && structuredContent !== null) return structuredContent;
  const [first] = result.content;
  const text = typeof first === "object" && first !== null && "text" in first ? first.text : null;
  if (typeof text !== "string") return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function makeToStep(turnId: string) {
  const measure = makeTurnUsage();
  return (event: ServerEvent): Effect.Effect<ReadonlyArray<HarnessEvent> | "Done", CodexError> => {
    switch (event._tag) {
      case "item/agentMessage/delta":
        return Effect.succeed([{ _tag: "Text", text: event.delta }]);
      case "item/reasoning/summaryTextDelta":
        return Effect.succeed([{ _tag: "Thinking", text: event.delta }]);
      case "item/started":
        if (event.item.type !== "mcpToolCall") return Effect.succeed([]);
        return Effect.succeed([{ _tag: "ToolStarted", ...toToolCall(event.item) }]);
      case "item/completed": {
        if (event.item.type !== "mcpToolCall") return Effect.succeed([]);
        const { status, durationMs, result } = event.item;
        return Effect.succeed([
          {
            _tag: "ToolFinished",
            ...toToolCall(event.item),
            failed: status !== "completed",
            result: readResult(result),
            tookMs: durationMs ?? null,
          },
        ]);
      }
      case "thread/tokenUsage/updated": {
        if (event.turnId !== turnId) return Effect.succeed([]);
        const usage: HarnessEvent = { _tag: "Usage", usage: measure(event.tokenUsage) };
        const window = event.tokenUsage.modelContextWindow;
        return Effect.succeed(
          window ? [usage, { _tag: "ContextWindow", tokens: window }] : [usage],
        );
      }
      case "error":
        return event.willRetry ? Effect.succeed([]) : Effect.fail(fromTurnError(event.error));
      case "turn/completed": {
        const { status, error } = event.turn;
        if (status === "completed") return Effect.succeed("Done");
        return Effect.fail(error ? fromTurnError(error) : new CodexError({ reason: "Failed" }));
      }
      case "Closed":
        return Effect.fail(new CodexError({ reason: "Stopped" }));
    }
  };
}

export function makeStreamChat(connect: Effect.Effect<Connection, CodexError>) {
  const conversations = makeConversations<Conversation>({
    idOf: ({ threadId }) => threadId,
    close: closeConversation,
    remove: (threadId) =>
      connect.pipe(
        Effect.flatMap((connection) => deleteThread(connection, threadId)),
        Effect.ignore,
      ),
  });

  const streamChat = (request: HarnessRequest): Stream.Stream<HarnessEvent, CodexError> => {
    const prompt = request.messages.at(-1);
    if (prompt?.role !== "user") return Stream.fail(new CodexError({ reason: "Failed" }));

    return Stream.unwrap(
      Effect.gen(function* () {
        const connection = yield* connect;
        const subscription = yield* connection.subscribe;
        const opened = yield* conversations.open(request, {
          start: (opening) => startConversation(connection, request, opening),
          resume: (saved) => resumeConversation(connection, request, saved),
          isAlive: (kept) => kept.connection === connection,
        });
        const { threadId } = opened;
        let turnId: string | undefined;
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
            conversations.release(request, opened, outcome === "Completed"),
          ),
        );

        turnId = yield* startTurn(connection, threadId, {
          model: request.model,
          text: prompt.text,
          images: prompt.images,
          effort: request.effort,
          summary: "auto",
        });
        const toStep = makeToStep(turnId);
        const saved = Stream.suspend(() =>
          outcome === "Completed" && request.conversation
            ? Stream.succeed<HarnessEvent>({ _tag: "Saved", session: threadId })
            : Stream.empty,
        );

        return threadEvents(subscription, threadId).pipe(
          Stream.mapEffect((event) =>
            toStep(event).pipe(
              Effect.tap((step) => (step === "Done" ? settle("Completed") : Effect.void)),
              Effect.tapError(() => settle("Failed")),
            ),
          ),
          Stream.takeWhile((step) => step !== "Done"),
          Stream.flattenIterable,
          Stream.concat(saved),
        );
      }),
    );
  };

  return { streamChat, forget: conversations.forget };
}

import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { CodexError, fromTurnError } from "./error.ts";

export interface ChatMessage {
  readonly role: "user" | "assistant";
  readonly text: string;
}

export interface ChatRequest {
  readonly conversationId: string;
  readonly model: string;
  readonly effort: string | null;
  readonly instructions: string;
  readonly messages: ReadonlyArray<ChatMessage>;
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

interface Conversation {
  readonly connection: Connection;
  readonly threadId: string;
  readonly instructions: string;
  readonly history: ReadonlyArray<ChatMessage>;
  readonly totals: ChatUsage;
}

const maxConversations = 20;

const noUsage: ChatUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
  reasoningTokens: 0,
};

function subtract(totals: ChatUsage, before: ChatUsage): ChatUsage {
  return {
    inputTokens: totals.inputTokens - before.inputTokens,
    cachedInputTokens: totals.cachedInputTokens - before.cachedInputTokens,
    cacheWriteTokens: totals.cacheWriteTokens - before.cacheWriteTokens,
    outputTokens: totals.outputTokens - before.outputTokens,
    reasoningTokens: totals.reasoningTokens - before.reasoningTokens,
  };
}

function isSameHistory(a: ReadonlyArray<ChatMessage>, b: ReadonlyArray<ChatMessage>) {
  return (
    a.length === b.length &&
    a.every((message, index) => message.role === b[index]?.role && message.text === b[index].text)
  );
}

function toItem({ role, text }: ChatMessage) {
  const type = role === "user" ? "input_text" : "output_text";
  return { type: "message", role, content: [{ type, text }] };
}

export function makeStreamChat() {
  const conversations = new Map<string, Conversation>();

  const close = ({ connection, threadId }: Pick<Conversation, "connection" | "threadId">) =>
    Effect.ignore(connection.request("thread/unsubscribe", { threadId }));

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
      return evicted ? close(evicted) : Effect.void;
    });

  const openThread = Effect.fnUntraced(function* (
    connection: Connection,
    { conversationId, model, instructions }: ChatRequest,
    history: ReadonlyArray<ChatMessage>,
  ) {
    const known = take(conversationId);
    if (
      known?.connection === connection &&
      known.instructions === instructions &&
      isSameHistory(known.history, history)
    ) {
      return { threadId: known.threadId, totals: known.totals };
    }
    if (known) yield* close(known);
    const { thread } = yield* connection.request("thread/start", {
      model,
      cwd: connection.cwd,
      sandbox: "read-only",
      approvalPolicy: "never",
      baseInstructions: instructions,
      ephemeral: true,
    });
    if (history.length > 0) {
      yield* connection
        .request("thread/inject_items", { threadId: thread.id, items: history.map(toItem) })
        .pipe(Effect.onError(() => close({ connection, threadId: thread.id })));
    }
    return { threadId: thread.id, totals: noUsage };
  });

  return (connection: Connection, request: ChatRequest): Stream.Stream<ChatEvent, CodexError> => {
    const prompt = request.messages.at(-1);
    if (prompt?.role !== "user") return Stream.fail(new CodexError({ reason: "Failed" }));
    const history = request.messages.slice(0, -1);

    return Stream.unwrap(
      Effect.gen(function* () {
        const subscription = yield* connection.subscribe;
        const opened = yield* openThread(connection, request, history);
        const { threadId } = opened;
        let totals = opened.totals;
        let turnId: string | undefined;
        let reply = "";
        let outcome: "Running" | "Completed" | "Failed" = "Running";
        const settle = (result: typeof outcome) =>
          Effect.sync(() => {
            outcome = result;
          });
        const interrupt = (id: string) =>
          Effect.ignore(connection.request("turn/interrupt", { threadId, turnId: id }));

        yield* Effect.addFinalizer(() =>
          outcome === "Completed"
            ? keep(request.conversationId, {
                connection,
                threadId,
                instructions: request.instructions,
                history: [...request.messages, { role: "assistant", text: reply }],
                totals,
              })
            : Effect.andThen(
                outcome === "Running" && turnId ? interrupt(turnId) : Effect.void,
                close({ connection, threadId }),
              ),
        );

        const { turn } = yield* connection.request("turn/start", {
          threadId,
          input: [{ type: "text", text: prompt.text, text_elements: [] }],
          model: request.model,
          effort: request.effort,
          summary: "auto",
        });
        turnId = turn.id;

        return Stream.fromSubscription(subscription).pipe(
          Stream.filter((event) => event._tag === "Closed" || event.threadId === threadId),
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

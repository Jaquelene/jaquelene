import { Effect, type PubSub, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { CodexError } from "./error.ts";
import type { Result } from "./protocol.ts";

export interface ThreadSetup {
  readonly model: string;
  readonly instructions: string;
  readonly config: Readonly<Record<string, unknown>>;
}

const lockedDown = { sandbox: "read-only", approvalPolicy: "never" } as const;

export interface TurnSetup {
  readonly model: string;
  readonly text: string;
  readonly images?: ReadonlyArray<string>;
  readonly effort?: string | null;
  readonly summary?: "auto";
}

export function startThread(
  connection: Connection,
  { model, instructions, config }: ThreadSetup,
  persists: boolean,
) {
  return Effect.map(
    connection.request("thread/start", {
      ...lockedDown,
      model,
      cwd: connection.cwd,
      baseInstructions: instructions,
      config,
      ephemeral: !persists,
    }),
    ({ thread }) => thread.id,
  );
}

export function resumeThread(
  connection: Connection,
  threadId: string,
  { model, instructions, config }: ThreadSetup,
) {
  return Effect.map(
    connection.request("thread/resume", {
      ...lockedDown,
      threadId,
      model,
      cwd: connection.cwd,
      baseInstructions: instructions,
      config,
      excludeTurns: true,
    }),
    ({ thread }) => thread.id,
  );
}

export const dropTurns = Effect.fnUntraced(function* (
  connection: Connection,
  threadId: string,
  drop: number,
) {
  let prompts = 0;
  let cursor: string | null | undefined = null;
  do {
    const page: Result<"thread/turns/list"> = yield* connection.request("thread/turns/list", {
      threadId,
      cursor,
      sortDirection: "desc",
      itemsView: "summary",
    });
    for (const { id, items } of page.data) {
      if (!items.some(({ type }) => type === "userMessage")) continue;
      prompts += 1;
      if (prompts === drop) {
        yield* connection.request("thread/revert", { threadId, beforeTurnId: id });
        return;
      }
    }
    cursor = page.nextCursor;
  } while (cursor);
  return yield* new CodexError({ reason: "Failed" });
});

export function deleteThread(connection: Connection, threadId: string) {
  return Effect.ignore(connection.request("thread/delete", { threadId }));
}

export function closeThread(connection: Connection, threadId: string) {
  return Effect.ignore(connection.request("thread/unsubscribe", { threadId }));
}

export function startTurn(
  connection: Connection,
  threadId: string,
  { text, images = [], ...setup }: TurnSetup,
) {
  return Effect.map(
    connection.request("turn/start", {
      threadId,
      input: [
        { type: "text", text, text_elements: [] },
        ...images.map((url) => ({ type: "image", url })),
      ],
      ...setup,
    }),
    ({ turn }) => turn.id,
  );
}

export function interruptTurn(connection: Connection, threadId: string, turnId: string) {
  return Effect.ignore(connection.request("turn/interrupt", { threadId, turnId }));
}

export function threadEvents(subscription: PubSub.Subscription<ServerEvent>, threadId: string) {
  return Stream.fromSubscription(subscription).pipe(
    Stream.filter((event) => event._tag === "Closed" || event.threadId === threadId),
  );
}

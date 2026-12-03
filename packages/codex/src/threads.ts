import { Effect, type PubSub, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";

export interface ThreadSetup {
  readonly model: string;
  readonly instructions: string;
  readonly config: Readonly<Record<string, unknown>> | null;
}

export interface TurnSetup {
  readonly model: string;
  readonly text: string;
  readonly effort?: string | null;
  readonly summary?: "auto";
}

export function startThread(connection: Connection, { model, instructions, config }: ThreadSetup) {
  return Effect.map(
    connection.request("thread/start", {
      model,
      cwd: connection.cwd,
      sandbox: "read-only",
      approvalPolicy: "never",
      baseInstructions: instructions,
      config,
      ephemeral: true,
    }),
    ({ thread }) => thread.id,
  );
}

export function closeThread(connection: Connection, threadId: string) {
  return Effect.ignore(connection.request("thread/unsubscribe", { threadId }));
}

export function startTurn(connection: Connection, threadId: string, { text, ...setup }: TurnSetup) {
  return Effect.map(
    connection.request("turn/start", {
      threadId,
      input: [{ type: "text", text, text_elements: [] }],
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

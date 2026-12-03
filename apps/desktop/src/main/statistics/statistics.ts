import { Context, Duration, Effect, Layer, PubSub, Schema, Stream } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatStatistics } from "#bridge/statistics.ts";
import { withThread } from "#main/chats/chat-store.ts";
import { type ChatActivity, Chats } from "#main/chats/chats.ts";
import { logFailure } from "#main/log.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

const sessionTimeout = Duration.toMillis("30 minutes");

type EventAction = ChatActivity["action"] | "open";

export class Statistics extends Context.Service<
  Statistics,
  {
    readonly recordOpen: (chatId: string) => Effect.Effect<void>;
    readonly watchChat: (chatId: string) => Stream.Stream<ChatStatistics | null>;
  }
>()("@jaquelene/desktop/Statistics") {
  static readonly layer = Layer.effect(Statistics)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chats = yield* Chats;
      const changedChatIds = yield* PubSub.unbounded<string>();

      const findChatStatistics = SqlSchema.findOne({
        Request: Schema.String,
        Result: ChatStatistics,
        execute: (chatId) => sql`
          ${withThread(sql, chatId)},
          chat_events AS (
            SELECT action, created_at - LAG(created_at) OVER (ORDER BY created_at) AS gap
            FROM events
            WHERE chat_id = ${chatId}
          )
          SELECT *
          FROM (
            SELECT
              COUNT(*) FILTER (WHERE messages.role = 'user') AS user_messages,
              COUNT(*) FILTER (WHERE messages.role = 'assistant') AS assistant_messages
            FROM thread
            JOIN messages ON messages.id = thread.id
          ), (
            SELECT
              COUNT(*) FILTER (WHERE action = 'edit') AS edits,
              COUNT(*) FILTER (WHERE action = 'regenerate') AS regenerations,
              COUNT(*) FILTER (WHERE gap IS NULL OR gap > ${sessionTimeout}) AS sessions,
              TOTAL(gap) FILTER (WHERE gap <= ${sessionTimeout}) AS play_time
            FROM chat_events
          )
        `,
      });

      const record = (chatId: string, action: EventAction) =>
        sql`
          INSERT INTO events (chat_id, chat_kind, action, created_at)
          SELECT id, kind, ${action}, ${Date.now()} FROM chats WHERE id = ${chatId}
        `.pipe(
          waitWhileBusy,
          Effect.catch((error) => logFailure("Couldn't record an event", error)),
          Effect.andThen(PubSub.publish(changedChatIds, chatId)),
          Effect.asVoid,
        );

      yield* Effect.forkScoped(
        Stream.runForEach(chats.activity, ({ chatId, action }) => record(chatId, action)),
      );

      const loadChat = (chatId: string) =>
        findChatStatistics(chatId).pipe(
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load statistics", error), null)),
        );

      return Statistics.of({
        recordOpen: (chatId) => record(chatId, "open"),
        watchChat: (chatId) =>
          Stream.unwrap(
            Effect.map(PubSub.subscribe(changedChatIds), (subscription) =>
              Stream.concat(
                Stream.succeed(chatId),
                Stream.fromSubscription(subscription).pipe(Stream.filter((id) => id === chatId)),
              ),
            ),
          ).pipe(Stream.mapEffect(loadChat)),
      });
    }),
  );
}

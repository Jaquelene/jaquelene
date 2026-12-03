import { Context, Effect, Layer, PubSub, Schema, Stream } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatStatistics } from "#bridge/statistics.ts";
import { type ChatActivity, Chats } from "#main/chats/chats.ts";
import { logFailure } from "#main/log.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

export class Statistics extends Context.Service<
  Statistics,
  {
    readonly watchChat: (chatId: string) => Stream.Stream<ChatStatistics | null>;
  }
>()("@jaquelene/desktop/Statistics") {
  static readonly layer = Layer.effect(Statistics)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chats = yield* Chats;
      const recorded = yield* PubSub.unbounded<string>();

      const findChatStatistics = SqlSchema.findAll({
        Request: Schema.String,
        Result: ChatStatistics,
        execute: (chatId) => sql`
          WITH RECURSIVE thread (id) AS (
            SELECT last_message_id FROM chats WHERE id = ${chatId}
            UNION ALL
            SELECT messages.parent_id
            FROM thread
            JOIN messages ON messages.id = thread.id
            WHERE messages.parent_id IS NOT NULL
          )
          SELECT
            COUNT(*) FILTER (WHERE messages.role = 'user') AS user_messages,
            COUNT(*) FILTER (WHERE messages.role = 'assistant') AS assistant_messages,
            (
              SELECT COUNT(*) FROM events WHERE chat_id = ${chatId} AND action = 'edit'
            ) AS edits,
            (
              SELECT COUNT(*) FROM events WHERE chat_id = ${chatId} AND action = 'regenerate'
            ) AS regenerations
          FROM thread
          JOIN messages ON messages.id = thread.id
        `,
      });

      const record = ({ chat, action }: ChatActivity) =>
        sql`INSERT INTO events ${sql.insert({ chatId: chat.id, chatKind: chat.kind, action, createdAt: Date.now() })}`.pipe(
          waitWhileBusy,
          Effect.catch((error) => logFailure("Couldn't record an event", error)),
          Effect.andThen(PubSub.publish(recorded, chat.id)),
        );

      yield* Effect.forkScoped(Stream.runForEach(chats.activity, record));

      const loadChat = (chatId: string) =>
        findChatStatistics(chatId).pipe(
          Effect.map(([statistics]) => statistics ?? null),
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load statistics", error), null)),
        );

      return Statistics.of({
        watchChat: (chatId) =>
          Stream.unwrap(
            Effect.map(PubSub.subscribe(recorded), (subscription) =>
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

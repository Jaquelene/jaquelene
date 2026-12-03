import { Context, Effect, Layer, PubSub, Schema, Stream } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatStatistics } from "#bridge/statistics.ts";
import { withThread } from "#main/chats/chat-store.ts";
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
      const changedChatIds = yield* PubSub.unbounded<string>();

      const findChatStatistics = SqlSchema.findOne({
        Request: Schema.String,
        Result: ChatStatistics,
        execute: (chatId) => sql`
          ${withThread(sql, chatId)}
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
          Effect.andThen(PubSub.publish(changedChatIds, chat.id)),
        );

      yield* Effect.forkScoped(Stream.runForEach(chats.activity, record));

      const loadChat = (chatId: string) =>
        findChatStatistics(chatId).pipe(
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load statistics", error), null)),
        );

      return Statistics.of({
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

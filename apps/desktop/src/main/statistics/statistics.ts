import { Context, Duration, Effect, Layer, PubSub, Schema, Stream, Struct } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatMessage } from "#bridge/chats.ts";
import { ChatStatistics, type Writing } from "#bridge/statistics.ts";
import { withThread } from "#main/chats/chat-store.ts";
import { type ChatActivity, Chats } from "#main/chats/chats.ts";
import { logFailure } from "#main/log.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

const sessionTimeout = Duration.toMillis("30 minutes");
const wordPattern = /\S+/g;

type EventAction = ChatActivity["action"] | "open";

const ThreadMessage = ChatMessage.mapFields(Struct.pick(["role", "text"]));
type ThreadMessage = typeof ThreadMessage.Type;

const EventStatistics = ChatStatistics.mapFields(Struct.omit(["user", "assistant"]));

function summarizeWriting(messages: readonly ThreadMessage[], role: ThreadMessage["role"]) {
  return messages.reduce<Writing>(
    (writing, message) =>
      message.role === role
        ? {
            messages: writing.messages + 1,
            words: writing.words + (message.text.match(wordPattern)?.length ?? 0),
          }
        : writing,
    { messages: 0, words: 0 },
  );
}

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

      const findThread = SqlSchema.findAll({
        Request: Schema.String,
        Result: ThreadMessage,
        execute: (chatId) => sql`
          ${withThread(sql, chatId)}
          SELECT messages.role, messages.text
          FROM thread
          JOIN messages ON messages.id = thread.id
        `,
      });

      const findEventStatistics = SqlSchema.findOne({
        Request: Schema.String,
        Result: EventStatistics,
        execute: (chatId) => sql`
          WITH chat_events AS (
            SELECT action, created_at, created_at - LAG(created_at) OVER (ORDER BY created_at) AS gap
            FROM events
            WHERE chat_id = ${chatId}
          )
          SELECT
            COUNT(*) FILTER (WHERE action = 'edit') AS edits,
            COUNT(*) FILTER (WHERE action = 'regenerate') AS regenerations,
            COUNT(*) FILTER (WHERE action = 'delete') AS deletions,
            COUNT(*) FILTER (WHERE gap IS NULL OR gap > ${sessionTimeout}) AS sessions,
            TOTAL(gap) FILTER (WHERE gap <= ${sessionTimeout}) AS play_time,
            COUNT(DISTINCT date(created_at / 1000, 'unixepoch', 'localtime')) AS days_played,
            MIN(created_at) AS first_played,
            MAX(created_at) AS last_played
          FROM chat_events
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
        Effect.all([findThread(chatId), findEventStatistics(chatId)]).pipe(
          Effect.map(([thread, events]): ChatStatistics => ({
            user: summarizeWriting(thread, "user"),
            assistant: summarizeWriting(thread, "assistant"),
            ...events,
          })),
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

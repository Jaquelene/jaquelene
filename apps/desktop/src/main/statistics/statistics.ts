import { Context, Duration, Effect, Layer, PubSub, Schema, Stream, Struct } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatMessage } from "#bridge/chats.ts";
import { ChatStatistics, type LastPlayedByChat } from "#bridge/statistics.ts";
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

function summarizeWriting(thread: readonly ThreadMessage[]) {
  const writing = { user: { messages: 0, words: 0 }, assistant: { messages: 0, words: 0 } };
  for (const { role, text } of thread) {
    writing[role].messages += 1;
    writing[role].words += text.match(wordPattern)?.length ?? 0;
  }
  return writing;
}

export class Statistics extends Context.Service<
  Statistics,
  {
    readonly recordOpen: (chatId: string) => Effect.Effect<void>;
    readonly watchChat: (chatId: string) => Stream.Stream<ChatStatistics | null>;
    readonly watchLastPlayed: Stream.Stream<LastPlayedByChat>;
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

      const findLastPlayed = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Schema.Struct({ chatId: Schema.String, playedAt: Schema.Number }),
        execute: () => sql`
          SELECT events.chat_id, MAX(events.created_at) AS played_at
          FROM events
          JOIN chats ON chats.id = events.chat_id
          WHERE chats.kind = 'campaign'
          GROUP BY events.chat_id
        `,
      });

      const record = (chatId: string, action: EventAction) =>
        sql`
          INSERT INTO events (chat_id, action, created_at)
          SELECT id, ${action}, ${Date.now()} FROM chats WHERE id = ${chatId}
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
            ...summarizeWriting(thread),
            ...events,
          })),
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load statistics", error), null)),
        );

      const loadLastPlayed = findLastPlayed(undefined).pipe(
        Effect.map((rows) => Object.fromEntries(rows.map((row) => [row.chatId, row.playedAt]))),
        waitWhileBusy,
        Effect.catch((error) =>
          Effect.as(logFailure("Couldn't load when campaigns were played", error), {}),
        ),
      );

      const watchChanges = (isRelevant: (chatId: string) => boolean) =>
        Stream.unwrap(
          Effect.map(PubSub.subscribe(changedChatIds), (subscription) =>
            Stream.concat(
              Stream.succeed(undefined),
              Stream.fromSubscription(subscription).pipe(Stream.filter(isRelevant)),
            ),
          ),
        );

      return Statistics.of({
        recordOpen: (chatId) => record(chatId, "open"),
        watchChat: (chatId) =>
          watchChanges((id) => id === chatId).pipe(Stream.mapEffect(() => loadChat(chatId))),
        watchLastPlayed: watchChanges(() => true).pipe(Stream.mapEffect(() => loadLastPlayed)),
      });
    }),
  );
}

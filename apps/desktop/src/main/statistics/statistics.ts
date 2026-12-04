import { Context, Duration, Effect, Layer, PubSub, Schema, Stream, Struct } from "effect";
import { SqlClient } from "effect/sql";
import { ChatKind, ChatMessage } from "#bridge/chats.ts";
import {
  ChatStatistics,
  type LastPlayedByChat,
  type OverallStatistics,
  ToolStatistics,
} from "#bridge/statistics.ts";
import { withThreads } from "#main/chats/chat-store.ts";
import { type ChatActivity, Chats } from "#main/chats/chats.ts";
import { logFailure } from "#main/log.ts";
import { SqlSchema } from "#main/storage/sql-schema.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

const sessionTimeout = Duration.toMillis("30 minutes");
const wordPattern = /\S+/g;

type EventAction = ChatActivity["action"] | "open";
type ChatCounts = Record<ChatKind, number>;

const Scope = Schema.Union([
  Schema.Struct({ chatId: Schema.String }),
  Schema.Struct({ kind: ChatKind }),
]);
type Scope = typeof Scope.Type;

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
    readonly watchOverall: Stream.Stream<OverallStatistics | null>;
    readonly watchLastPlayed: Stream.Stream<LastPlayedByChat>;
  }
>()("@jaquelene/desktop/Statistics") {
  static readonly layer = Layer.effect(Statistics)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chats = yield* Chats;
      const changedChatIds = yield* PubSub.unbounded<string>();

      const whereChats = (scope: Scope) =>
        "kind" in scope ? sql`chats.kind = ${scope.kind}` : sql`chats.id = ${scope.chatId}`;

      const findThread = SqlSchema.findAll({
        Request: Scope,
        Result: ThreadMessage,
        execute: (scope) => sql`
          ${withThreads(sql, whereChats(scope))}
          SELECT messages.role, messages.text
          FROM thread
          JOIN messages ON messages.id = thread.id
        `,
      });

      const findEventStatistics = SqlSchema.findOne({
        Request: Scope,
        Result: EventStatistics,
        execute: (scope) => sql`
          WITH scoped_events AS (
            SELECT
              events.action,
              events.created_at,
              events.created_at - LAG(events.created_at) OVER (
                PARTITION BY events.chat_id ORDER BY events.created_at
              ) AS gap
            FROM events
            JOIN chats ON chats.id = events.chat_id
            WHERE ${whereChats(scope)}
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
          FROM scoped_events
        `,
      });

      const findToolStatistics = SqlSchema.findOne({
        Request: Schema.Void,
        Result: ToolStatistics,
        execute: () => sql`
          WITH tool_steps AS (
            SELECT
              step.value ->> '_tag' AS tool,
              step.value ->> 'status' AS status,
              json_array(step.value ->> 'campaignId', step.value ->> 'id') AS document,
              step.value ->> 'added' AS added,
              step.value ->> 'removed' AS removed
            FROM messages, json_each(messages.steps) AS step
            WHERE step.value ->> '_tag' NOT IN ('Thought', 'Compaction')
              AND step.value ->> 'status' <> 'running'
          )
          SELECT
            COUNT(*) AS calls,
            COUNT(*) FILTER (WHERE status = 'failed') AS failed,
            COUNT(*) FILTER (WHERE status IN ('declined', 'blocked')) AS declined,
            COUNT(DISTINCT document) FILTER (
              WHERE tool = 'EditDocument' AND status = 'done'
            ) AS documents_edited,
            COUNT(*) FILTER (WHERE tool = 'CreateDocument' AND status = 'done') AS documents_created,
            TOTAL(added) FILTER (WHERE status = 'done') AS lines_added,
            TOTAL(removed) FILTER (WHERE status = 'done') AS lines_removed
          FROM tool_steps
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

      const loadScope = (scope: Scope) =>
        Effect.all([findThread(scope), findEventStatistics(scope)]).pipe(
          Effect.map(([thread, events]): ChatStatistics => ({
            ...summarizeWriting(thread),
            ...events,
          })),
        );

      const loadKind = (kind: ChatKind, chats: number) =>
        Effect.map(loadScope({ kind }), (statistics) => ({ chats, ...statistics }));

      const loadStatistics = <A>(load: Effect.Effect<A, unknown>) =>
        load.pipe(
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load statistics", error), null)),
        );

      const loadOverall = (counts: ChatCounts) =>
        loadStatistics(
          Effect.all({
            campaigns: loadKind("campaign", counts.campaign),
            assistantChats: loadKind("assistant", counts.assistant),
            tools: findToolStatistics(undefined),
          }),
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

      const chatCounts = Stream.zipLatestWith(
        chats.changes("campaign"),
        chats.changes("assistant"),
        (campaign, assistant): ChatCounts => ({
          campaign: campaign.length,
          assistant: assistant.length,
        }),
      ).pipe(
        Stream.changesWith((a, b) => a.campaign === b.campaign && a.assistant === b.assistant),
      );

      return Statistics.of({
        recordOpen: (chatId) => record(chatId, "open"),
        watchChat: (chatId) =>
          watchChanges((id) => id === chatId).pipe(
            Stream.mapEffect(() => loadStatistics(loadScope({ chatId }))),
          ),
        watchOverall: Stream.zipLatestWith(
          chatCounts,
          watchChanges(() => true),
          (counts) => counts,
        ).pipe(Stream.mapEffect(loadOverall)),
        watchLastPlayed: watchChanges(() => true).pipe(Stream.mapEffect(() => loadLastPlayed)),
      });
    }),
  );
}

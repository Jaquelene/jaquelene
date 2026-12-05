import { Context, Effect, Layer, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { CompactionRecord } from "#bridge/compaction.ts";
import { ChatStore, withThread } from "#main/chats/chat-store.ts";
import { makeChangeSignals } from "#main/storage/change-signals.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const LatestCompaction = CompactionRecord.mapFields((fields) => ({
  throughId: fields.throughId,
  summary: fields.summary,
}));
type LatestCompaction = typeof LatestCompaction.Type;

export class CompactionStore extends Context.Service<
  CompactionStore,
  {
    readonly latest: (chatId: string) => Effect.Effect<LatestCompaction | null>;
    readonly changes: (chatId: string) => Stream.Stream<ReadonlyArray<CompactionRecord>>;
    readonly save: (chatId: string, record: CompactionRecord) => Effect.Effect<void>;
    readonly rewrite: (chatId: string, throughId: string, summary: string) => Effect.Effect<void>;
    readonly remove: (chatId: string, throughId: string) => Effect.Effect<void>;
    readonly forgetCovering: (chatId: string, messageId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CompactionStore") {
  static readonly layer = Layer.effect(CompactionStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chatStore = yield* ChatStore;
      const compactions = yield* makeChangeSignals;

      const write = (
        chatId: string,
        statement: Effect.Effect<unknown, { readonly _tag: string }>,
      ) => statement.pipe(Effect.andThen(compactions.announce(chatId)), runQuery);

      const decodeLatest = decodeRows(LatestCompaction);
      const findLatest = (chatId: string) =>
        sql`
          ${withThread(sql, chatId)}
          SELECT compactions.through_id, compactions.summary
          FROM thread
          JOIN compactions ON compactions.through_id = thread.id
          ORDER BY thread.depth
          LIMIT 1
        `.pipe(decodeLatest);

      const decodeCompactions = decodeRows(CompactionRecord);
      const findCompactions = (chatId: string) =>
        sql`
          ${withThread(sql, chatId)}
          SELECT compactions.*
          FROM thread
          JOIN compactions ON compactions.through_id = thread.id
          ORDER BY thread.depth
        `.pipe(decodeCompactions);

      return CompactionStore.of({
        latest: (chatId) =>
          findLatest(chatId).pipe(
            Effect.map(([found]) => found ?? null),
            runQuery,
          ),
        changes: (chatId) =>
          Stream.zipLatest(compactions.changes(chatId), chatStore.threadChanges(chatId)).pipe(
            Stream.mapEffect(() => runQuery(findCompactions(chatId))),
          ),
        save: (chatId, record) =>
          write(chatId, sql`INSERT OR REPLACE INTO compactions ${sql.insert(record)}`),
        rewrite: (chatId, throughId, summary) =>
          write(
            chatId,
            sql`UPDATE compactions SET summary = ${summary} WHERE through_id = ${throughId}`,
          ),
        remove: (chatId, throughId) =>
          write(chatId, sql`DELETE FROM compactions WHERE through_id = ${throughId}`),
        forgetCovering: (chatId, messageId) =>
          write(
            chatId,
            sql`
            WITH RECURSIVE covering (id) AS (
              SELECT ${messageId}
              UNION ALL
              SELECT messages.id FROM covering JOIN messages ON messages.parent_id = covering.id
            )
            DELETE FROM compactions WHERE through_id IN (SELECT id FROM covering)
          `,
          ),
      });
    }),
  );
}

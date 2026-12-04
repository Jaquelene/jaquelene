import { Context, Effect, Layer, Stream, SubscriptionRef } from "effect";
import { SqlClient } from "effect/sql";
import { CompactionRecord } from "#bridge/compaction.ts";
import { ChatStore, withThread } from "#main/chats/chat-store.ts";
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
    readonly save: (record: CompactionRecord) => Effect.Effect<void>;
    readonly rewrite: (throughId: string, summary: string) => Effect.Effect<void>;
    readonly remove: (throughId: string) => Effect.Effect<void>;
    readonly forgetCovering: (messageId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CompactionStore") {
  static readonly layer = Layer.effect(CompactionStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chatStore = yield* ChatStore;
      const changeCount = yield* SubscriptionRef.make(0);

      const write = (statement: Effect.Effect<unknown, { readonly _tag: string }>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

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
          Stream.zipLatest(
            SubscriptionRef.changes(changeCount),
            chatStore.threadChanges(chatId),
          ).pipe(Stream.mapEffect(() => runQuery(findCompactions(chatId)))),
        save: (record) => write(sql`INSERT OR REPLACE INTO compactions ${sql.insert(record)}`),
        rewrite: (throughId, summary) =>
          write(sql`UPDATE compactions SET summary = ${summary} WHERE through_id = ${throughId}`),
        remove: (throughId) => write(sql`DELETE FROM compactions WHERE through_id = ${throughId}`),
        forgetCovering: (messageId) =>
          write(sql`
            WITH RECURSIVE covering (id) AS (
              SELECT ${messageId}
              UNION ALL
              SELECT messages.id FROM covering JOIN messages ON messages.parent_id = covering.id
            )
            DELETE FROM compactions WHERE through_id IN (SELECT id FROM covering)
          `),
      });
    }),
  );
}

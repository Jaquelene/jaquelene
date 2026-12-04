import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient } from "effect/sql";
import { CompactionRecord } from "#bridge/compaction.ts";
import { withThread } from "#main/chats/chat-store.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { SqlSchema } from "#main/storage/sql-schema.ts";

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
      const changeCount = yield* SubscriptionRef.make(0);

      const write = (statement: Effect.Effect<unknown, { readonly _tag: string }>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      const findLatest = SqlSchema.findAll({
        Request: Schema.String,
        Result: LatestCompaction,
        execute: (chatId) => sql`
          ${withThread(sql, chatId)}
          SELECT compactions.through_id, compactions.summary
          FROM thread
          JOIN compactions ON compactions.through_id = thread.id
          ORDER BY thread.depth
          LIMIT 1
        `,
      });

      const findAll = SqlSchema.findAll({
        Request: Schema.String,
        Result: CompactionRecord,
        execute: (chatId) => sql`
          SELECT compactions.*
          FROM compactions
          JOIN messages ON messages.id = compactions.through_id
          WHERE messages.chat_id = ${chatId}
          ORDER BY compactions.created_at DESC
        `,
      });

      return CompactionStore.of({
        latest: (chatId) =>
          findLatest(chatId).pipe(
            Effect.map(([found]) => found ?? null),
            runQuery,
          ),
        changes: (chatId) =>
          SubscriptionRef.changes(changeCount).pipe(
            Stream.mapEffect(() => runQuery(findAll(chatId))),
          ),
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

import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { withThread } from "#main/chats/chat-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const Compaction = Schema.Struct({
  throughId: Schema.String,
  summary: Schema.String,
});
export type Compaction = typeof Compaction.Type;

export class CompactionStore extends Context.Service<
  CompactionStore,
  {
    readonly latest: (chatId: string) => Effect.Effect<Compaction | null>;
    readonly save: (compaction: Compaction) => Effect.Effect<void>;
    readonly forgetCovering: (messageId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CompactionStore") {
  static readonly layer = Layer.effect(CompactionStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findLatest = SqlSchema.findAll({
        Request: Schema.String,
        Result: Compaction,
        execute: (chatId) => sql`
          ${withThread(sql, chatId)}
          SELECT compactions.through_id, compactions.summary
          FROM thread
          JOIN compactions ON compactions.through_id = thread.id
          ORDER BY thread.depth
          LIMIT 1
        `,
      });

      return CompactionStore.of({
        latest: (chatId) =>
          findLatest(chatId).pipe(
            Effect.map(([found]) => found ?? null),
            runQuery,
          ),
        save: ({ throughId, summary }) =>
          sql`
            INSERT OR REPLACE INTO compactions
            ${sql.insert({ throughId, summary, createdAt: Date.now() })}
          `.pipe(Effect.asVoid, runQuery),
        forgetCovering: (messageId) =>
          sql`
            WITH RECURSIVE covering (id) AS (
              SELECT ${messageId}
              UNION ALL
              SELECT messages.id FROM covering JOIN messages ON messages.parent_id = covering.id
            )
            DELETE FROM compactions WHERE through_id IN (SELECT id FROM covering)
          `.pipe(Effect.asVoid, runQuery),
      });
    }),
  );
}

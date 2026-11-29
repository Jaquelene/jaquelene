import { Context, Effect, Layer } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import type { ModelChoice } from "#bridge/providers.ts";

export interface Usage {
  readonly inputTokens: number | null;
  readonly cachedInputTokens: number | null;
  readonly cacheWriteTokens: number | null;
  readonly outputTokens: number | null;
  readonly reasoningTokens: number | null;
  readonly cost: number | null;
}

export interface UsageRecord extends Usage, Pick<ModelChoice, "provider" | "model"> {
  readonly id: string;
  readonly upstreamProvider: string | null;
  readonly generationId: string | null;
  readonly chatId: string;
  readonly messageId: string;
  readonly createdAt: number;
}

export class UsageStore extends Context.Service<
  UsageStore,
  { readonly save: (record: UsageRecord) => Effect.Effect<void, SqlError.SqlError> }
>()("@jaquelene/desktop/UsageStore") {
  static readonly layer = Layer.effect(UsageStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      return UsageStore.of({
        save: (record) => {
          const row = {
            id: record.id,
            provider: record.provider,
            model: record.model,
            upstream_provider: record.upstreamProvider,
            generation_id: record.generationId,
            chat_id: record.chatId,
            message_id: record.messageId,
            input_tokens: record.inputTokens,
            cached_input_tokens: record.cachedInputTokens,
            cache_write_tokens: record.cacheWriteTokens,
            output_tokens: record.outputTokens,
            reasoning_tokens: record.reasoningTokens,
            cost: record.cost,
            created_at: record.createdAt,
          };
          return Effect.asVoid(sql`INSERT OR REPLACE INTO usage ${sql.insert(row)}`);
        },
      });
    }),
  );
}

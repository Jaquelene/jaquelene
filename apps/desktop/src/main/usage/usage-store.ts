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

export interface UsageRecord extends Pick<ModelChoice, "provider" | "model"> {
  readonly id: string;
  readonly upstreamProvider: string | null;
  readonly generationId: string | null;
  readonly chatId: string;
  readonly messageId: string;
  readonly usage: Usage | null;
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
        save: ({ usage, ...details }) =>
          Effect.asVoid(sql`INSERT OR REPLACE INTO usage ${sql.insert({ ...details, ...usage })}`),
      });
    }),
  );
}

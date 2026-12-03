import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import type { ModelChoice } from "#bridge/providers.ts";
import {
  ModelUsage,
  ReplyUsage,
  UsagePeriod,
  type UsageRange,
  type UsageSummary,
} from "#bridge/usage.ts";
import { logFailure } from "#main/log.ts";
import type { ReplyOutcome } from "#main/providers/chat-provider.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";
import { getPeriodStarts } from "#main/usage/period-starts.ts";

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
  readonly outcome: ReplyOutcome | null;
  readonly createdAt: number;
}

export class UsageStore extends Context.Service<
  UsageStore,
  {
    readonly save: (record: UsageRecord) => Effect.Effect<void, SqlError.SqlError>;
    readonly watch: (range: UsageRange) => Stream.Stream<UsageSummary | null>;
    readonly watchChat: (chatId: string) => Stream.Stream<ReadonlyArray<ReplyUsage> | null>;
  }
>()("@jaquelene/desktop/UsageStore") {
  static readonly layer = Layer.effect(UsageStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const saveCount = yield* SubscriptionRef.make(0);

      const findFirstUse = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Schema.Struct({ createdAt: Schema.Number }),
        execute: () => sql`SELECT created_at FROM usage ORDER BY created_at LIMIT 1`,
      });

      const findPeriods = SqlSchema.findAll({
        Request: Schema.fromJsonString(Schema.Array(Schema.Number)),
        Result: UsagePeriod,
        execute: (starts) => sql`
          WITH periods AS (
            SELECT value AS start, LEAD(value, 1, ${Number.MAX_SAFE_INTEGER}) OVER (ORDER BY value) AS next_start
            FROM json_each(${starts})
          )
          SELECT
            start,
            IIF(COUNT(id) = 0, 0, SUM(input_tokens)) AS input_tokens,
            IIF(COUNT(id) = 0, 0, SUM(output_tokens)) AS output_tokens,
            IIF(COUNT(id) = 0, 0, SUM(cost)) AS cost
          FROM periods
          LEFT JOIN usage ON created_at >= start AND created_at < next_start
          GROUP BY start
          ORDER BY start
        `,
      });

      const findModels = SqlSchema.findAll({
        Request: Schema.Number,
        Result: ModelUsage,
        execute: (start) => sql`
          SELECT
            provider, model, COUNT(*) AS requests,
            COUNT(*) FILTER (WHERE outcome = 'stopped') AS stopped,
            COUNT(*) FILTER (WHERE outcome = 'failed') AS failed,
            COUNT(*) FILTER (
              WHERE outcome IS NOT 'failed' AND (input_tokens IS NULL OR output_tokens IS NULL)
            ) AS unknown_tokens,
            COUNT(*) FILTER (WHERE outcome IS NOT 'failed' AND cost IS NULL) AS unknown_costs,
            SUM(input_tokens) AS input_tokens,
            SUM(cached_input_tokens) AS cached_input_tokens,
            SUM(output_tokens) AS output_tokens,
            SUM(reasoning_tokens) AS reasoning_tokens,
            SUM(cost) AS cost
          FROM usage
          WHERE created_at >= ${start}
          GROUP BY provider, model
          ORDER BY SUM(cost) DESC NULLS LAST, requests DESC
        `,
      });

      const findReplies = SqlSchema.findAll({
        Request: Schema.String,
        Result: ReplyUsage,
        execute: (chatId) => sql`
          SELECT message_id, input_tokens, output_tokens, cost
          FROM usage
          WHERE chat_id = ${chatId} AND outcome IS NOT 'failed'
        `,
      });

      const summarize = Effect.fnUntraced(function* (range: UsageRange) {
        const [first] = yield* findFirstUse(undefined);
        const starts = getPeriodStarts(range, first?.createdAt ?? Date.now());
        const periods = yield* findPeriods(starts);
        const models = yield* findModels(Math.min(...starts));
        return { range, periods, models };
      });

      const reloadAfterSaves = <A, E>(load: Effect.Effect<A, E>) =>
        SubscriptionRef.changes(saveCount).pipe(
          Stream.mapEffect(() =>
            load.pipe(
              waitWhileBusy,
              Effect.catch((error) => Effect.as(logFailure("Couldn't load usage", error), null)),
            ),
          ),
        );

      return UsageStore.of({
        save: ({ usage, ...details }) =>
          sql`INSERT OR REPLACE INTO usage ${sql.insert({ ...details, ...usage })}`.pipe(
            Effect.andThen(SubscriptionRef.update(saveCount, (count) => count + 1)),
            waitWhileBusy,
          ),
        watch: (range) => reloadAfterSaves(summarize(range)),
        watchChat: (chatId) => reloadAfterSaves(findReplies(chatId)),
      });
    }),
  );
}

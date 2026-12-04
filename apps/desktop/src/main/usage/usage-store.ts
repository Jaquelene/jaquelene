import { Context, Effect, Layer, Schema, Stream, Struct, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import type { ModelChoice } from "#bridge/providers.ts";
import {
  FailureReason,
  ModelUsage,
  ReplyUsage,
  type UsageFilter,
  UsageKind,
  type UsageOutcome,
  UsagePeriod,
  UsageSource,
  type UsageSummary,
} from "#bridge/usage.ts";
import { logFailure } from "#main/log.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { decodeRows, SqlSchema } from "#main/storage/sql-schema.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";
import { getPeriodStarts } from "#main/usage/period-starts.ts";

const decodeCreatedAts = decodeRows(Schema.Struct({ createdAt: Schema.NullOr(Schema.Number) }));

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
  readonly kind: UsageKind;
  readonly upstreamProvider: string | null;
  readonly generationId: string | null;
  readonly chatId: string;
  readonly messageId: string;
  readonly usage: Usage | null;
  readonly outcome: UsageOutcome | null;
  readonly failureReason: FailureReason | null;
  readonly createdAt: number;
}

const ModelTotals = ModelUsage.mapFields(Struct.omit(["failures"]));

const SourceSince = Schema.Struct({ source: UsageSource, start: Schema.Number });

const FailureCount = Schema.Struct({
  provider: ModelUsage.fields.provider,
  model: ModelUsage.fields.model,
  kind: UsageKind,
  reason: FailureReason,
  count: Schema.Number,
});

export class UsageStore extends Context.Service<
  UsageStore,
  {
    readonly save: (record: UsageRecord) => Effect.Effect<void, SqlError.SqlError>;
    readonly watch: (filter: UsageFilter) => Stream.Stream<UsageSummary | null>;
    readonly watchChat: (chatId: string) => Stream.Stream<ReadonlyArray<ReplyUsage> | null>;
    readonly lastReplyAt: (chatId: string) => Effect.Effect<number | null>;
  }
>()("@jaquelene/desktop/UsageStore") {
  static readonly layer = Layer.effect(UsageStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const saveCount = yield* SubscriptionRef.make(0);
      yield* runQuery(sql`UPDATE usage SET outcome = 'stopped' WHERE outcome IS NULL`);

      const settledFrom = (source: UsageSource) =>
        source === "all"
          ? sql`outcome IS NOT NULL`
          : sql`outcome IS NOT NULL AND chat_id IN (SELECT id FROM chats WHERE kind = ${source})`;

      const costOf = (kind: UsageKind) =>
        sql`IIF(COUNT(id) FILTER (WHERE kind = ${kind}) = 0, 0, SUM(cost) FILTER (WHERE kind = ${kind}))`;

      const findFirstUse = SqlSchema.findAll({
        Request: UsageSource,
        Result: Schema.Struct({ createdAt: Schema.Number }),
        execute: (source) => sql`
          SELECT created_at FROM usage WHERE ${settledFrom(source)} ORDER BY created_at LIMIT 1
        `,
      });

      const findPeriods = SqlSchema.findAll({
        Request: Schema.Struct({
          source: UsageSource,
          starts: Schema.fromJsonString(Schema.Array(Schema.Number)),
        }),
        Result: UsagePeriod,
        execute: ({ source, starts }) => sql`
          WITH periods AS (
            SELECT value AS start, LEAD(value, 1, ${Number.MAX_SAFE_INTEGER}) OVER (ORDER BY value) AS next_start
            FROM json_each(${starts})
          )
          SELECT
            start,
            IIF(COUNT(id) = 0, 0, SUM(input_tokens)) AS input_tokens,
            IIF(COUNT(id) = 0, 0, SUM(output_tokens)) AS output_tokens,
            ${costOf("reply")} AS reply_cost,
            ${costOf("image")} AS image_cost
          FROM periods
          LEFT JOIN usage
            ON created_at >= start AND created_at < next_start AND ${settledFrom(source)}
          GROUP BY start
          ORDER BY start
        `,
      });

      const findModels = SqlSchema.findAll({
        Request: SourceSince,
        Result: ModelTotals,
        execute: ({ source, start }) => sql`
          SELECT
            provider, model, kind, COUNT(*) AS requests,
            COUNT(*) FILTER (WHERE outcome = 'stopped') AS stopped,
            COUNT(*) FILTER (
              WHERE outcome <> 'failed' AND (input_tokens IS NULL OR output_tokens IS NULL)
            ) AS unknown_tokens,
            COUNT(*) FILTER (WHERE outcome <> 'failed' AND cost IS NULL) AS unknown_costs,
            SUM(input_tokens) AS input_tokens,
            SUM(cached_input_tokens) AS cached_input_tokens,
            SUM(output_tokens) AS output_tokens,
            SUM(reasoning_tokens) AS reasoning_tokens,
            SUM(cost) AS cost
          FROM usage
          WHERE created_at >= ${start} AND ${settledFrom(source)}
          GROUP BY provider, model, kind
          ORDER BY SUM(cost) DESC NULLS LAST, requests DESC
        `,
      });

      const findFailures = SqlSchema.findAll({
        Request: SourceSince,
        Result: FailureCount,
        execute: ({ source, start }) => sql`
          SELECT provider, model, kind, IFNULL(failure_reason, 'other') AS reason, COUNT(*) AS count
          FROM usage
          WHERE created_at >= ${start} AND outcome = 'failed' AND ${settledFrom(source)}
          GROUP BY provider, model, kind, reason
          ORDER BY count DESC
        `,
      });

      const findReplies = SqlSchema.findAll({
        Request: Schema.String,
        Result: ReplyUsage,
        execute: (chatId) => sql`
          SELECT message_id, kind, outcome, input_tokens, output_tokens, cost
          FROM usage
          WHERE chat_id = ${chatId} AND outcome IN ('complete', 'stopped')
        `,
      });

      const summarize = Effect.fnUntraced(function* ({ range, source }: UsageFilter) {
        const [first] = yield* findFirstUse(source);
        const starts = getPeriodStarts(range, first?.createdAt ?? Date.now());
        const periods = yield* findPeriods({ source, starts });
        const since = { source, start: Math.min(...starts) };
        const failures = yield* findFailures(since);
        const models = (yield* findModels(since)).map((totals) => ({
          ...totals,
          failures: failures.flatMap(({ provider, model, kind, ...failure }) =>
            provider === totals.provider && model === totals.model && kind === totals.kind
              ? [failure]
              : [],
          ),
        }));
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
        watch: (filter) => reloadAfterSaves(summarize(filter)),
        watchChat: (chatId) => reloadAfterSaves(findReplies(chatId)),
        lastReplyAt: (chatId) =>
          sql`
            SELECT MAX(created_at) AS created_at FROM usage
            WHERE chat_id = ${chatId} AND kind = 'reply'
          `.pipe(
            decodeCreatedAts,
            Effect.map(([row]) => row?.createdAt ?? null),
            runQuery,
          ),
      });
    }),
  );
}

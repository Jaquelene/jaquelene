import { Context, Effect, Layer, Schema, Stream, Struct, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import type { ModelChoice } from "#bridge/providers.ts";
import {
  ChatUsageRecord,
  FailureReason,
  ModelUsage,
  type UsageFilter,
  UsageKind,
  type UsageOutcome,
  UsagePeriod,
  type UsageScope,
  type UsageSummary,
} from "#bridge/usage.ts";
import { ChatStore, withThread } from "#main/chats/chat-store.ts";
import { logFailure } from "#main/log.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";
import { getPeriodStarts } from "#main/usage/period-starts.ts";

const decodeCreatedAts = decodeRows(Schema.Struct({ createdAt: Schema.NullOr(Schema.Number) }));
const decodeContextWindows = decodeRows(
  Schema.Struct({ model: Schema.String, contextWindow: Schema.Number }),
);
const decodeContextTokens = decodeRows(Schema.Struct({ tokens: Schema.Number }));
const decodeInputSizes = decodeRows(
  Schema.Struct({
    characters: Schema.NullOr(Schema.Number),
    tokens: Schema.NullOr(Schema.Number),
  }),
);
const calibrationSamples = 20;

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
  readonly chatId: string | null;
  readonly messageId: string | null;
  readonly inputCharacters: number | null;
  readonly contextWindow: number | null;
  readonly usage: Usage | null;
  readonly outcome: UsageOutcome | null;
  readonly failureReason: FailureReason | null;
  readonly createdAt: number;
}

const ModelTotals = ModelUsage.mapFields(Struct.omit(["failures"]));

interface ScopeSince extends UsageScope {
  readonly start: number;
}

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
    readonly watchChat: (chatId: string) => Stream.Stream<ReadonlyArray<ChatUsageRecord> | null>;
    readonly watchContextTokens: (chatId: string) => Stream.Stream<number | null>;
    readonly lastReplyAt: (chatId: string) => Effect.Effect<number | null>;
    readonly charactersPerToken: (
      chatId: string,
      choice: Pick<ModelChoice, "provider" | "model">,
    ) => Effect.Effect<number | null>;
    readonly contextWindows: (
      provider: ModelChoice["provider"],
    ) => Effect.Effect<ReadonlyMap<string, number>>;
  }
>()("@jaquelene/desktop/UsageStore") {
  static readonly layer = Layer.effect(UsageStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const chatStore = yield* ChatStore;
      const saveCount = yield* SubscriptionRef.make(0);
      yield* runQuery(sql`UPDATE usage SET outcome = 'stopped' WHERE outcome IS NULL`);

      const settledFrom = ({ provider, source }: UsageScope) =>
        source === "all"
          ? sql`outcome IS NOT NULL AND provider = ${provider}`
          : sql`outcome IS NOT NULL AND provider = ${provider} AND chat_id IN (SELECT id FROM chats WHERE kind = ${source})`;

      const costOf = (kind: UsageKind) =>
        sql`IIF(COUNT(id) FILTER (WHERE kind = ${kind}) = 0, 0, SUM(cost) FILTER (WHERE kind = ${kind}))`;

      const decodeFirstUses = decodeRows(Schema.Struct({ createdAt: Schema.Number }));
      const findFirstUse = (scope: UsageScope) =>
        sql`
          SELECT created_at FROM usage WHERE ${settledFrom(scope)} ORDER BY created_at LIMIT 1
        `.pipe(decodeFirstUses);

      const costsByKind = sql.csv(UsageKind.literals.map((kind) => sql`${kind}, ${costOf(kind)}`));

      const decodePeriods = decodeRows(
        Schema.Struct({
          ...UsagePeriod.fields,
          costs: Schema.fromJsonString(UsagePeriod.fields.costs),
        }),
      );
      const findPeriods = ({ starts, ...scope }: UsageScope & { starts: ReadonlyArray<number> }) =>
        sql`
          WITH periods AS (
            SELECT value AS start, LEAD(value, 1, ${Number.MAX_SAFE_INTEGER}) OVER (ORDER BY value) AS next_start
            FROM json_each(${JSON.stringify(starts)})
          )
          SELECT
            start,
            IIF(COUNT(id) = 0, 0, SUM(input_tokens)) AS input_tokens,
            IIF(COUNT(id) = 0, 0, SUM(output_tokens)) AS output_tokens,
            json_object(${costsByKind}) AS costs
          FROM periods
          LEFT JOIN usage
            ON created_at >= start AND created_at < next_start AND ${settledFrom(scope)}
          GROUP BY start
          ORDER BY start
        `.pipe(decodePeriods);

      const decodeModels = decodeRows(ModelTotals);
      const findModels = ({ start, ...scope }: ScopeSince) =>
        sql`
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
          WHERE created_at >= ${start} AND ${settledFrom(scope)}
          GROUP BY provider, model, kind
          ORDER BY SUM(cost) DESC NULLS LAST, requests DESC
        `.pipe(decodeModels);

      const decodeFailures = decodeRows(FailureCount);
      const findFailures = ({ start, ...scope }: ScopeSince) =>
        sql`
          SELECT provider, model, kind, IFNULL(failure_reason, 'other') AS reason, COUNT(*) AS count
          FROM usage
          WHERE created_at >= ${start} AND outcome = 'failed' AND ${settledFrom(scope)}
          GROUP BY provider, model, kind, reason
          ORDER BY count DESC
        `.pipe(decodeFailures);

      const decodeChatRecords = decodeRows(ChatUsageRecord);
      const findChatRecords = (chatId: string) =>
        sql`
          SELECT message_id, kind, outcome, input_tokens, output_tokens, cost
          FROM usage
          WHERE chat_id = ${chatId} AND outcome IN ('complete', 'stopped')
        `.pipe(decodeChatRecords);

      const findContextTokens = (chatId: string) =>
        sql`
          ${withThread(sql, chatId)}
          SELECT usage.input_tokens + usage.output_tokens AS tokens
          FROM thread
          JOIN usage ON usage.message_id = thread.id
          WHERE usage.kind = 'reply' AND usage.outcome IN ('complete', 'stopped')
            AND usage.input_tokens IS NOT NULL AND usage.output_tokens IS NOT NULL
          ORDER BY thread.depth, usage.created_at DESC
          LIMIT 1
        `.pipe(
          decodeContextTokens,
          Effect.map(([row]) => row?.tokens ?? null),
        );

      const summarize = Effect.fnUntraced(function* ({ range, ...scope }: UsageFilter) {
        const [first] = yield* findFirstUse(scope);
        const starts = getPeriodStarts(range, first?.createdAt ?? Date.now());
        const periods = yield* findPeriods({ ...scope, starts });
        const since = { ...scope, start: Math.min(...starts) };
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

      const loadUsage = <A, E>(load: Effect.Effect<A, E>) =>
        load.pipe(
          waitWhileBusy,
          Effect.catch((error) => Effect.as(logFailure("Couldn't load usage", error), null)),
        );

      const reloadAfterSaves = <A, E>(load: Effect.Effect<A, E>) =>
        SubscriptionRef.changes(saveCount).pipe(Stream.mapEffect(() => loadUsage(load)));

      return UsageStore.of({
        save: ({ usage, ...details }) =>
          sql`INSERT OR REPLACE INTO usage ${sql.insert({ ...details, ...usage })}`.pipe(
            Effect.andThen(SubscriptionRef.update(saveCount, (count) => count + 1)),
            waitWhileBusy,
          ),
        watch: (filter) => reloadAfterSaves(summarize(filter)),
        watchChat: (chatId) => reloadAfterSaves(findChatRecords(chatId)),
        watchContextTokens: (chatId) =>
          Stream.zipLatest(
            SubscriptionRef.changes(saveCount),
            chatStore.threadChanges(chatId),
          ).pipe(
            Stream.mapEffect(() => loadUsage(findContextTokens(chatId))),
            Stream.changes,
          ),
        lastReplyAt: (chatId) =>
          sql`
            SELECT MAX(created_at) AS created_at FROM usage
            WHERE chat_id = ${chatId} AND kind = 'reply'
          `.pipe(
            decodeCreatedAts,
            Effect.map(([row]) => row?.createdAt ?? null),
            runQuery,
          ),
        charactersPerToken: (chatId, { provider, model }) =>
          sql`
            SELECT SUM(input_characters) AS characters, SUM(input_tokens) AS tokens
            FROM (
              SELECT input_characters, input_tokens FROM usage
              WHERE provider = ${provider} AND model = ${model}
                AND input_characters IS NOT NULL AND input_tokens > 0
              ORDER BY chat_id = ${chatId} DESC, created_at DESC
              LIMIT ${calibrationSamples}
            )
          `.pipe(
            decodeInputSizes,
            Effect.map(([row]) =>
              row?.characters && row.tokens ? row.characters / row.tokens : null,
            ),
            runQuery,
          ),
        contextWindows: (provider) =>
          sql`
            SELECT model, context_window, MAX(created_at) AS measured_at FROM usage
            WHERE provider = ${provider} AND context_window IS NOT NULL
            GROUP BY model
          `.pipe(
            decodeContextWindows,
            Effect.map(
              (rows) => new Map(rows.map(({ model, contextWindow }) => [model, contextWindow])),
            ),
            runQuery,
          ),
      });
    }),
  );
}

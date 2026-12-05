import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChatKind } from "#bridge/chats.ts";
import { ModelChoice, ProviderId } from "#bridge/providers.ts";

export const UsageRange = Schema.Literals(["sevenDays", "thirtyDays", "allTime"]);
export type UsageRange = typeof UsageRange.Type;

export const UsageSource = Schema.Literals(["all", ...ChatKind.literals]);
export type UsageSource = typeof UsageSource.Type;

export const UsageScope = Schema.Struct({ provider: ProviderId, source: UsageSource });
export type UsageScope = typeof UsageScope.Type;

export const UsageFilter = Schema.Struct({ ...UsageScope.fields, range: UsageRange });
export type UsageFilter = typeof UsageFilter.Type;

export const FailureReason = Schema.Literals([
  "setup",
  "limit",
  "unavailable",
  "tooLong",
  "blocked",
  "other",
]);
export type FailureReason = typeof FailureReason.Type;

export const UsageKind = Schema.Literals(["reply", "compaction", "image"]);
export type UsageKind = typeof UsageKind.Type;

export const UsageOutcome = Schema.Literals(["complete", "stopped", "failed"]);
export type UsageOutcome = typeof UsageOutcome.Type;

export const UsagePeriod = Schema.Struct({
  start: Schema.Number,
  inputTokens: Schema.NullOr(Schema.Number),
  outputTokens: Schema.NullOr(Schema.Number),
  costs: Schema.Record(UsageKind, Schema.NullOr(Schema.Number)),
});
export type UsagePeriod = typeof UsagePeriod.Type;

export const ModelUsage = Schema.Struct({
  provider: ModelChoice.fields.provider,
  model: ModelChoice.fields.model,
  kind: UsageKind,
  requests: Schema.Number,
  stopped: Schema.Number,
  failures: Schema.Array(Schema.Struct({ reason: FailureReason, count: Schema.Number })),
  unknownTokens: Schema.Number,
  unknownCosts: Schema.Number,
  inputTokens: Schema.NullOr(Schema.Number),
  cachedInputTokens: Schema.NullOr(Schema.Number),
  outputTokens: Schema.NullOr(Schema.Number),
  reasoningTokens: Schema.NullOr(Schema.Number),
  cost: Schema.NullOr(Schema.Number),
});
export type ModelUsage = typeof ModelUsage.Type;

export const UsageSummary = Schema.Struct({
  range: UsageRange,
  periods: Schema.Array(UsagePeriod),
  models: Schema.Array(ModelUsage),
});
export type UsageSummary = typeof UsageSummary.Type;

export const ChatUsageRecord = Schema.Struct({
  messageId: Schema.String,
  kind: UsageKind,
  outcome: UsageOutcome,
  inputTokens: Schema.NullOr(Schema.Number),
  outputTokens: Schema.NullOr(Schema.Number),
  cost: Schema.NullOr(Schema.Number),
});
export type ChatUsageRecord = typeof ChatUsageRecord.Type;

export class UsageRpcs extends RpcGroup.make(
  Rpc.make("WatchUsage", {
    payload: UsageFilter,
    success: Schema.NullOr(UsageSummary),
    stream: true,
  }),
  Rpc.make("WatchChatUsage", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.Array(ChatUsageRecord)),
    stream: true,
  }),
  Rpc.make("WatchContextTokens", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.Number),
    stream: true,
  }),
) {}

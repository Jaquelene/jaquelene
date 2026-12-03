import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ModelChoice } from "#bridge/providers.ts";

export const CompactionThreshold = Schema.Literals(["early", "balanced", "late"]);
export type CompactionThreshold = typeof CompactionThreshold.Type;

export const RecentLength = Schema.Literals(["short", "medium", "long"]);
export type RecentLength = typeof RecentLength.Type;

export const CompactionSettings = Schema.Struct({
  enabled: Schema.Boolean,
  threshold: CompactionThreshold,
  recent: RecentLength,
  model: Schema.NullOr(ModelChoice),
});
export type CompactionSettings = typeof CompactionSettings.Type;

export const defaultCompactionSettings: CompactionSettings = {
  enabled: true,
  threshold: "balanced",
  recent: "medium",
  model: null,
};

export class CompactionRpcs extends RpcGroup.make(
  Rpc.make("WatchCompactionSettings", { success: CompactionSettings, stream: true }),
  Rpc.make("SetCompactionSettings", { payload: { settings: CompactionSettings } }),
) {}

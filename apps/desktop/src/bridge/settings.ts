import type { AnySetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { compactionSettings } from "#bridge/compaction.ts";
import { recallSettings } from "#bridge/recall.ts";

export const allSettings: ReadonlyArray<AnySetting> = [
  ...Object.values(compactionSettings).flatMap((group) => Object.values(group)),
  ...Object.values(recallSettings).flatMap((group) => Object.values(group)),
  narratorReadsLinkedDocuments,
];

export class SettingRejected extends Schema.TaggedError<SettingRejected>()("SettingRejected", {
  key: Schema.String,
}) {}

export class SettingsRpcs extends RpcGroup.make(
  Rpc.make("WatchSettings", { success: Schema.Record(Schema.String, Schema.Json), stream: true }),
  Rpc.make("SetSetting", {
    payload: { key: Schema.String, value: Schema.Json },
    error: SettingRejected,
  }),
) {}

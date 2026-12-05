import { type AnySetting, defineScope } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { assistantAccess } from "#bridge/approvals.ts";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { turnedOffProviders } from "#bridge/chats.ts";
import { compactionSettings } from "#bridge/compaction.ts";
import { displaySettings } from "#bridge/display.ts";
import { imageModel } from "#bridge/images.ts";
import { openRouterZeroDataRetention } from "#bridge/openrouter.ts";
import { recallSettings } from "#bridge/recall.ts";
import { appTheme } from "#bridge/theme.ts";

export const allSettings: ReadonlyArray<AnySetting> = [
  ...Object.values(compactionSettings),
  ...Object.values(recallSettings),
  narratorReadsLinkedDocuments,
  ...Object.values(turnedOffProviders),
  assistantAccess,
  appTheme,
  imageModel,
  openRouterZeroDataRetention,
  displaySettings.interfaceSize,
  displaySettings.pointerCursors,
  displaySettings.assistantFont,
  displaySettings.assistantTextSize,
  ...Object.values(displaySettings.showThinking),
];

export const campaignOverrides = defineScope("campaign", [
  compactionSettings.enabled,
  compactionSettings.threshold,
  compactionSettings.recent,
  recallSettings.enabled,
  recallSettings.amount,
  narratorReadsLinkedDocuments,
  displaySettings.showThinking.campaign,
]);

export class SettingRejected extends Schema.TaggedError<SettingRejected>()("SettingRejected", {
  key: Schema.String,
}) {}

export class SettingsRpcs extends RpcGroup.make(
  Rpc.make("WatchSettings", { success: Schema.Record(Schema.String, Schema.Json), stream: true }),
  Rpc.make("SetSetting", {
    payload: { key: Schema.String, value: Schema.Json },
    error: SettingRejected,
  }),
  Rpc.make("WatchCampaignSettings", {
    payload: { chatId: Schema.String },
    success: Schema.Record(Schema.String, Schema.Json),
    stream: true,
  }),
  Rpc.make("SetCampaignSetting", {
    payload: { chatId: Schema.String, key: Schema.String, value: Schema.Json },
    error: SettingRejected,
  }),
  Rpc.make("ClearCampaignSetting", { payload: { chatId: Schema.String, key: Schema.String } }),
  Rpc.make("WatchOverridingCampaigns", {
    success: Schema.Record(Schema.String, Schema.Array(Schema.String)),
    stream: true,
  }),
) {}

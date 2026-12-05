import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const CampaignScenarios = Schema.Record(Schema.String, Schema.String);
export type CampaignScenarios = typeof CampaignScenarios.Type;

export const CampaignSettings = Schema.Struct({
  readsLinkedDocuments: Schema.Boolean,
});
export type CampaignSettings = typeof CampaignSettings.Type;

export const defaultCampaignSettings: CampaignSettings = { readsLinkedDocuments: false };

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("WatchCampaignScenarios", { success: CampaignScenarios, stream: true }),
  Rpc.make("GetCampaignExcerpt", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.String),
  }),
  Rpc.make("WatchCampaignNarrator", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.String),
    stream: true,
  }),
  Rpc.make("SetCampaignNarrator", {
    payload: { chatId: Schema.String, narratorId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("WatchCampaignSettings", { success: CampaignSettings, stream: true }),
  Rpc.make("SetCampaignSettings", { payload: { settings: CampaignSettings } }),
) {}

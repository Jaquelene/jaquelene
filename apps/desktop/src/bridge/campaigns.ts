import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const CampaignCovers = Schema.Record(Schema.String, Schema.String);
export type CampaignCovers = typeof CampaignCovers.Type;

export const CampaignSettings = Schema.Struct({
  readsLinkedDocuments: Schema.Boolean,
});
export type CampaignSettings = typeof CampaignSettings.Type;

export const defaultCampaignSettings: CampaignSettings = { readsLinkedDocuments: false };

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("WatchCampaignCovers", { success: CampaignCovers, stream: true }),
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

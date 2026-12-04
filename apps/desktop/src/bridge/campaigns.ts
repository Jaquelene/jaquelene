import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const CampaignCovers = Schema.Record(Schema.String, Schema.String);
export type CampaignCovers = typeof CampaignCovers.Type;

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("WatchCampaignCovers", { success: CampaignCovers, stream: true }),
  Rpc.make("SetCampaignCover", {
    payload: { chatId: Schema.String, assetId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("WatchCampaignNarrator", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.String),
    stream: true,
  }),
  Rpc.make("SetCampaignNarrator", {
    payload: { chatId: Schema.String, narratorId: Schema.NullOr(Schema.String) },
  }),
) {}

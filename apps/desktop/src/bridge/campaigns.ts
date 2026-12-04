import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";

export const CampaignSetup = Schema.Struct({
  worldId: Schema.NullOr(Schema.String),
  pcId: Schema.NullOr(Schema.String),
  narratorId: Schema.NullOr(Schema.String),
  openingId: Schema.NullOr(Schema.String),
});
export type CampaignSetup = typeof CampaignSetup.Type;
export type CampaignSlot = keyof CampaignSetup;

export const CampaignCovers = Schema.Record(Schema.String, Schema.String);
export type CampaignCovers = typeof CampaignCovers.Type;

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("WatchCampaignCovers", { success: CampaignCovers, stream: true }),
  Rpc.make("SetCampaignCover", {
    payload: { chatId: Schema.String, assetId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("WatchCampaignSetups", { success: Schema.Array(CampaignSetup), stream: true }),
  Rpc.make("StartCampaign", {
    payload: { ...CampaignSetup.fields, title: Schema.NonEmptyString },
    success: Chat,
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

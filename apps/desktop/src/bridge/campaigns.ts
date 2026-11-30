import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";
import { NoteSummary } from "#bridge/notes.ts";

export const CampaignSetup = Schema.Struct({
  premiseId: Schema.String,
  instructionsId: Schema.NullOr(Schema.String),
  firstSceneId: Schema.NullOr(Schema.String),
});
export type CampaignSetup = typeof CampaignSetup.Type;

export const CampaignPreview = Schema.Struct({
  notes: Schema.Array(NoteSummary),
  characterCount: Schema.Number,
});
export type CampaignPreview = typeof CampaignPreview.Type;

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("GetCampaignSetups", { success: Schema.Array(CampaignSetup) }),
  Rpc.make("PreviewCampaign", { payload: CampaignSetup.fields, success: CampaignPreview }),
  Rpc.make("StartCampaign", { payload: CampaignSetup.fields, success: Chat }),
) {}

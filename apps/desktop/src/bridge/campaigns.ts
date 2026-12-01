import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";

export const CampaignSetup = Schema.Struct({
  scenarioId: Schema.NullOr(Schema.String),
  firstSceneId: Schema.NullOr(Schema.String),
  instructionsId: Schema.NullOr(Schema.String),
});
export type CampaignSetup = typeof CampaignSetup.Type;

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("GetCampaignSetups", { success: Schema.Array(CampaignSetup) }),
  Rpc.make("StartCampaign", {
    payload: { ...CampaignSetup.fields, title: Schema.NonEmptyString },
    success: Chat,
  }),
) {}

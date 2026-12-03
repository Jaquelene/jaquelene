import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChangeError, Chat, NewMessage } from "#bridge/chats.ts";

export const AgentContext = Schema.Union([
  Schema.TaggedStruct("Document", { id: Schema.String }),
  Schema.TaggedStruct("Campaign", { id: Schema.String }),
  Schema.TaggedStruct("CampaignDocument", { campaignId: Schema.String, id: Schema.String }),
]);
export type AgentContext = typeof AgentContext.Type;

export class AgentRpcs extends RpcGroup.make(
  Rpc.make("SendAgentMessage", {
    payload: {
      ...NewMessage,
      chatId: Schema.NullOr(Schema.String),
      context: Schema.NullOr(AgentContext),
    },
    success: Schema.String,
    error: ChangeError,
  }),
  Rpc.make("WatchAgentThreads", {
    payload: { context: AgentContext },
    success: Schema.Array(Chat),
    stream: true,
  }),
) {}

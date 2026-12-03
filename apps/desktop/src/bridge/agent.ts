import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChangeError, Chat, NewMessage } from "#bridge/chats.ts";

export const AgentAttachment = Schema.Union([
  Schema.TaggedStruct("Document", { id: Schema.String }),
  Schema.TaggedStruct("Campaign", { id: Schema.String }),
  Schema.TaggedStruct("KnowledgeDocument", { campaignId: Schema.String, id: Schema.String }),
]);
export type AgentAttachment = typeof AgentAttachment.Type;

export class AgentRpcs extends RpcGroup.make(
  Rpc.make("SendAgentMessage", {
    payload: {
      ...NewMessage,
      chatId: Schema.NullOr(Schema.String),
      attachment: Schema.NullOr(AgentAttachment),
    },
    success: Schema.String,
    error: ChangeError,
  }),
  Rpc.make("WatchAgentThreads", {
    payload: { attachment: AgentAttachment },
    success: Schema.Array(Chat),
    stream: true,
  }),
) {}

import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChangeError, Chat, NewMessage } from "#bridge/chats.ts";

export const AssistantAttachment = Schema.Union([
  Schema.TaggedStruct("Document", { id: Schema.String }),
  Schema.TaggedStruct("Campaign", { id: Schema.String }),
]);
export type AssistantAttachment = typeof AssistantAttachment.Type;

export class AssistantRpcs extends RpcGroup.make(
  Rpc.make("SendAssistantMessage", {
    payload: {
      ...NewMessage,
      chatId: Schema.NullOr(Schema.String),
      attachment: Schema.NullOr(AssistantAttachment),
    },
    success: Schema.String,
    error: ChangeError,
  }),
  Rpc.make("WatchAssistantThreads", {
    payload: { attachment: AssistantAttachment },
    success: Schema.Array(Chat),
    stream: true,
  }),
) {}

import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ModelChoice } from "#bridge/providers.ts";

export const Chat = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  choice: Schema.NullOr(ModelChoice),
});
export type Chat = typeof Chat.Type;

export const ChatMessage = Schema.Struct({
  id: Schema.String,
  versionIds: Schema.Array(Schema.String),
  role: Schema.Literals(["user", "assistant"]),
  status: Schema.Literals(["streaming", "complete", "stopped", "failed"]),
  thinking: Schema.String,
  text: Schema.String,
  error: Schema.NullOr(Schema.String),
});
export type ChatMessage = typeof ChatMessage.Type;

export const ChatEvent = Schema.Union([
  Schema.TaggedStruct("Opened", { chat: Chat, messages: Schema.Array(ChatMessage) }),
  Schema.TaggedStruct("MessageChanged", { message: ChatMessage }),
]);
export type ChatEvent = typeof ChatEvent.Type;

export class ChatNotFound extends Schema.TaggedError<ChatNotFound>()("ChatNotFound", {}) {}

export class ChatBusy extends Schema.TaggedError<ChatBusy>()("ChatBusy", {}) {}

const NewMessage = { text: Schema.NonEmptyString, choice: ModelChoice };
const ChatTarget = { chatId: Schema.String };
const DraftTarget = { chatId: Schema.NullOr(Schema.String) };
const ChangeError = Schema.Union([ChatNotFound, ChatBusy]);

export class ChatRpcs extends RpcGroup.make(
  Rpc.make("WatchChats", { success: Schema.Array(Chat), stream: true }),
  Rpc.make("WatchChat", {
    payload: ChatTarget,
    success: ChatEvent,
    error: ChatNotFound,
    stream: true,
  }),
  Rpc.make("StartChat", { payload: NewMessage, success: Chat }),
  Rpc.make("SendMessage", {
    payload: { ...ChatTarget, ...NewMessage },
    error: ChangeError,
  }),
  Rpc.make("EditMessage", {
    payload: { ...ChatTarget, messageId: Schema.String, text: Schema.NonEmptyString },
    error: ChangeError,
  }),
  Rpc.make("DeleteMessages", {
    payload: { ...ChatTarget, firstId: Schema.String, lastId: Schema.String },
    error: ChangeError,
  }),
  Rpc.make("RegenerateReply", {
    payload: { ...ChatTarget, choice: ModelChoice },
    error: ChangeError,
  }),
  Rpc.make("SelectVersion", {
    payload: { ...ChatTarget, messageId: Schema.String },
    error: ChangeError,
  }),
  Rpc.make("GetDraft", { payload: DraftTarget, success: Schema.String }),
  Rpc.make("SaveDraft", { payload: { ...DraftTarget, text: Schema.String } }),
  Rpc.make("StopReply", { payload: ChatTarget }),
  Rpc.make("DeleteChats", { payload: { chatIds: Schema.Array(Schema.String) } }),
) {}

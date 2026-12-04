import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { type Capability, ModelChoice, ProviderId, providerIdsOf } from "#bridge/providers.ts";
import { ReplyStep } from "#bridge/steps.ts";

export const ChatKind = Schema.Literals(["campaign", "assistant"]);
export type ChatKind = typeof ChatKind.Type;

export function byChatKind<T>(make: (kind: ChatKind) => T): Record<ChatKind, T> {
  return { campaign: make("campaign"), assistant: make("assistant") };
}

interface ModelRule {
  readonly providers: ReadonlyArray<ProviderId>;
  readonly need: Capability | null;
}

export const modelRules: Record<ChatKind, ModelRule> = {
  campaign: { providers: providerIdsOf("api"), need: null },
  assistant: { providers: ProviderId.literals, need: "tools" },
};

export const Chat = Schema.Struct({
  id: Schema.String,
  kind: ChatKind,
  title: Schema.String,
  choice: Schema.NullOr(ModelChoice),
  updatedAt: Schema.Number,
});
export type Chat = typeof Chat.Type;

export const KnowledgeRole = Schema.Literals(["world", "pc"]);
export type KnowledgeRole = typeof KnowledgeRole.Type;

export const KnowledgeSnapshot = Schema.Struct({
  documentId: Schema.String,
  role: Schema.NullOr(KnowledgeRole),
  name: Schema.String,
  text: Schema.String,
});
export type KnowledgeSnapshot = typeof KnowledgeSnapshot.Type;

const ImageIds = Schema.Array(Schema.String);

export function imageLabel(index: number) {
  return `Image ${index + 1}`;
}

export const ChatMessage = Schema.Struct({
  id: Schema.String,
  versionIds: Schema.Array(Schema.String),
  role: Schema.Literals(["user", "assistant"]),
  status: Schema.Literals(["streaming", "complete", "stopped", "failed"]),
  steps: Schema.Array(ReplyStep),
  text: Schema.String,
  imageIds: ImageIds,
  knowledge: Schema.Array(KnowledgeSnapshot),
  reusedKnowledge: Schema.Array(KnowledgeSnapshot),
  error: Schema.NullOr(Schema.String),
  createdAt: Schema.Number,
  endedAt: Schema.NullOr(Schema.Number),
  waitedMs: Schema.Number,
});
export type ChatMessage = typeof ChatMessage.Type;

export const ChatEvent = Schema.Union([
  Schema.TaggedStruct("Opened", {
    chat: Chat,
    messages: Schema.Array(ChatMessage),
    pendingKnowledge: Schema.Array(KnowledgeSnapshot),
  }),
  Schema.TaggedStruct("MessageChanged", { message: ChatMessage }),
]);
export type ChatEvent = typeof ChatEvent.Type;

export class ChatNotFound extends Schema.TaggedError<ChatNotFound>()("ChatNotFound", {}) {}

export class ChatBusy extends Schema.TaggedError<ChatBusy>()("ChatBusy", {}) {}

export const NewMessage = {
  text: Schema.String,
  imageIds: Schema.optionalKey(ImageIds),
  choice: ModelChoice,
};

export const ChatDraft = Schema.Struct({ text: Schema.String, imageIds: ImageIds });
export type ChatDraft = typeof ChatDraft.Type;

const ChatTarget = { chatId: Schema.String };
export const ChangeError = Schema.Union([ChatNotFound, ChatBusy]);

export class ChatRpcs extends RpcGroup.make(
  Rpc.make("WatchChats", {
    payload: { kind: ChatKind },
    success: Schema.Array(Chat),
    stream: true,
  }),
  Rpc.make("WatchReplyingChats", { success: Schema.Array(Schema.String), stream: true }),
  Rpc.make("WatchChat", {
    payload: ChatTarget,
    success: ChatEvent,
    error: ChatNotFound,
    stream: true,
  }),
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
  Rpc.make("GetDraft", { payload: ChatTarget, success: ChatDraft }),
  Rpc.make("SaveDraftText", { payload: { ...ChatTarget, text: Schema.String } }),
  Rpc.make("SaveDraftImages", { payload: { ...ChatTarget, imageIds: ImageIds } }),
  Rpc.make("StopReply", { payload: ChatTarget }),
  Rpc.make("DeleteChats", { payload: { chatIds: Schema.Array(Schema.String) } }),
) {}

import { Stream } from "effect";
import type { Chat, ChatEvent, ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { type BackendClient, callBackend } from "#renderer/backend/client.ts";
import { createLiveValue, createLiveValues } from "#renderer/backend/live-value.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { forgetVisits } from "#renderer/visits.ts";

export interface OpenChat {
  chat: Chat;
  messages: readonly ChatMessage[];
  pendingKnowledge: readonly KnowledgeSnapshot[];
}

function applyEvent(current: OpenChat | null, event: ChatEvent): OpenChat | null {
  if (event._tag === "Opened") return event;
  if (!current) return null;

  const { message } = event;
  return {
    ...current,
    messages: current.messages.map((known) => (known.id === message.id ? message : known)),
  };
}

function watchChat(backend: BackendClient, chatId: string) {
  return backend.WatchChat({ chatId }).pipe(
    Stream.scan<OpenChat | null, ChatEvent>(() => null, applyEvent),
    Stream.filter((chat) => chat !== null),
    Stream.catchTag("ChatNotFound", () => Stream.succeed(null)),
  );
}

export const liveChats = createLiveValues((chatId: string) => chatId, watchChat);

export async function loadChat(chatId: string) {
  const chat = liveChats(chatId);
  await chat.load();
  return chat.get() ?? null;
}

export async function deleteChats(chatIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteChats({ chatIds }));
  liveChats.forget(chatIds);
  forgetDrafts(chatIds);
  forgetVisits(chatIds);
}

export const replyingChatIds = createLiveValue((backend) => backend.WatchReplyingChats());

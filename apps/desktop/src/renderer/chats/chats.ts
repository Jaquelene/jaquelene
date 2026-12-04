import { Effect, Option, Stream } from "effect";
import type { Chat, ChatEvent, ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { type BackendClient, callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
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
  );
}

export function loadChat(chatId: string, signal: AbortSignal) {
  return callBackend(
    (backend) =>
      watchChat(backend, chatId).pipe(
        Stream.runHead,
        Effect.map(Option.getOrNull),
        Effect.catchTag("ChatNotFound", () => Effect.succeed(null)),
      ),
    signal,
  );
}

export async function deleteChats(chatIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteChats({ chatIds }));
  forgetDrafts(chatIds);
  forgetVisits(chatIds);
}

export const replyingChatIds = createLiveValue((backend) => backend.WatchReplyingChats());

export function createOpenChat(chatId: string) {
  return createLiveValue((backend) => watchChat(backend, chatId));
}

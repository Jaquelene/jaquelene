import { toasts } from "@jaquelene/ui/toast";
import { Stream } from "effect";
import type { Chat, ChatEvent, ChatMessage } from "#bridge/chats.ts";
import { type BackendClient, callBackend } from "#renderer/backend/client.ts";
import { createLiveValue, createLiveValues } from "#renderer/backend/live-value.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { forgetVisits } from "#renderer/visits.ts";

export interface OpenChat {
  chat: Chat;
  messages: readonly ChatMessage[];
  hasOlder: boolean;
}

type ThreadChange = Extract<ChatEvent, { _tag: "ThreadChanged" }>;

function changeThread(current: OpenChat, { chat, afterId, messages }: ThreadChange): OpenChat {
  if (afterId === null) return { chat, messages, hasOlder: false };
  const index = current.messages.findIndex(({ id }) => id === afterId);
  if (index === -1) return { chat, messages, hasOlder: true };
  return {
    chat,
    messages: [...current.messages.slice(0, index + 1), ...messages],
    hasOlder: current.hasOlder,
  };
}

function applyEvent(current: OpenChat | null, event: ChatEvent): OpenChat | null {
  if (event._tag === "Opened") {
    const { chat, messages, hasOlder } = event;
    return { chat, messages, hasOlder };
  }
  if (!current) return null;
  if (event._tag === "ThreadChanged") return changeThread(current, event);
  if (event._tag === "OlderMessagesLoaded") {
    if (current.messages[0]?.id !== event.beforeId) return current;
    return {
      ...current,
      messages: [...event.messages, ...current.messages],
      hasOlder: event.hasOlder,
    };
  }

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

export const liveChat = createLiveValues((chatId: string) => chatId, watchChat);

const loadingOlder = new Set<string>();

export function loadOlderMessages(chatId: string) {
  const open = liveChat(chatId).get();
  const beforeId = open?.messages[0]?.id;
  if (!open?.hasOlder || !beforeId || loadingOlder.has(chatId)) return;
  loadingOlder.add(chatId);
  callBackend((backend) => backend.LoadOlderMessages({ chatId, beforeId }))
    .catch(() => toasts.add({ title: "Couldn’t load earlier messages" }))
    .finally(() => loadingOlder.delete(chatId));
}

export function renameChat(chatId: string, title: string) {
  callBackend((backend) => backend.RenameChat({ chatId, title })).catch(() =>
    toasts.add({ title: "Couldn’t rename the chat" }),
  );
}

export async function deleteChats(chatIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteChats({ chatIds }));
  liveChat.forget(chatIds);
  forgetDrafts(chatIds);
  forgetVisits(chatIds);
}

export const replyingChatIds = createLiveValue((backend) => backend.WatchReplyingChats());

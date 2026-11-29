import { Stream } from "effect";
import type { Chat, ChatEvent, ChatMessage } from "#bridge/chats.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const chats = createLiveValue((backend) => backend.WatchChats());

interface OpenChat {
  chat: Chat;
  messages: readonly ChatMessage[];
}

function applyEvent(current: OpenChat | null, event: ChatEvent): OpenChat | null {
  if (event._tag === "Opened") return event;
  if (!current) return null;

  const { message } = event;
  const isKnown = current.messages.some(({ id }) => id === message.id);
  return {
    ...current,
    messages: isKnown
      ? current.messages.map((known) => (known.id === message.id ? message : known))
      : [...current.messages, message],
  };
}

export function createOpenChat(chatId: string) {
  return createLiveValue((backend) =>
    backend
      .WatchChat({ chatId })
      .pipe(Stream.scan<OpenChat | null, ChatEvent>(() => null, applyEvent)),
  );
}

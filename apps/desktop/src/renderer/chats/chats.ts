import { Effect, Option, Stream } from "effect";
import type { Chat, ChatEvent, ChatMessage } from "#bridge/chats.ts";
import { type BackendClient, callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const chats = createLiveValue((backend) => backend.WatchChats());

export interface OpenChat {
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

export function createOpenChat(chatId: string) {
  return createLiveValue((backend) => watchChat(backend, chatId));
}

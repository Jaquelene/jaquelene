import type { ChatMessage } from "#bridge/chats.ts";

const defaultCharactersPerToken = 3.5;

export interface TokenCounter {
  readonly text: (...texts: ReadonlyArray<string>) => number;
  readonly messages: (messages: ReadonlyArray<Pick<ChatMessage, "text" | "knowledge">>) => number;
}

export function makeTokenCounter(charactersPerToken: number | null): TokenCounter {
  const perToken = charactersPerToken ?? defaultCharactersPerToken;
  const text = (...texts: ReadonlyArray<string>) =>
    texts.reduce((total, text) => total + Math.ceil(text.length / perToken), 0);
  return {
    text,
    messages: (messages) =>
      messages.reduce(
        (total, message) =>
          total + text(message.text, ...message.knowledge.map((snapshot) => snapshot.text)),
        0,
      ),
  };
}

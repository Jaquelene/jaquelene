import type { ChatMessage } from "#bridge/chats.ts";

const charsPerToken = 3.5;

export function countTokens(...texts: ReadonlyArray<string>) {
  return texts.reduce((total, text) => total + Math.ceil(text.length / charsPerToken), 0);
}

export function countMessageTokens(
  messages: ReadonlyArray<Pick<ChatMessage, "text" | "knowledge">>,
) {
  return messages.reduce(
    (total, { text, knowledge }) =>
      total + countTokens(text, ...knowledge.map((snapshot) => snapshot.text)),
    0,
  );
}

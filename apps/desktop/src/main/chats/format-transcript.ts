import type { ChatMessage } from "#bridge/chats.ts";

const roleLabels: Record<ChatMessage["role"], string> = { user: "USER", assistant: "ASSISTANT" };

export function formatTranscript(
  messages: ReadonlyArray<ChatMessage>,
  replaceLinks: (text: string) => string,
) {
  return messages
    .map(({ role, text }) => `${roleLabels[role]}: ${replaceLinks(text).trim()}`)
    .join("\n\n");
}

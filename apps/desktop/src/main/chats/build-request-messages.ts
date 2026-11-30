import type { ChatMessage } from "#bridge/chats.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const firstPrompt: RequestMessage = { role: "user", content: "Begin." };

export function buildRequestMessages(
  { background, replaceLinks }: ChatContext,
  history: readonly ChatMessage[],
): RequestMessage[] {
  const messages = history
    .filter(({ text }) => text !== "")
    .map(({ role, text }) => ({ role, content: replaceLinks(text) }));

  return [
    ...(background === "" ? [] : [{ role: "system" as const, content: background }]),
    ...(messages[0]?.role === "assistant" ? [firstPrompt] : []),
    ...messages,
  ];
}

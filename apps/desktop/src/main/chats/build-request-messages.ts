import type { ChatMessage } from "#bridge/chats.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

const firstPrompt: RequestMessage = { role: "user", content: "Begin." };
const summaryHeading = "A summary of the earlier conversation, which you no longer see in full:";

export function buildRequestMessages(
  { background, replaceLinks }: ChatContext,
  history: readonly ChatMessage[],
  summary: string | null = null,
): RequestMessage[] {
  const messages = history
    .filter(({ text }) => text !== "")
    .map(({ role, text }) => ({ role, content: replaceLinks(text) }));

  return [
    ...(background === "" ? [] : [{ role: "system" as const, content: background }]),
    ...(summary ? [{ role: "system" as const, content: `${summaryHeading}\n\n${summary}` }] : []),
    ...(messages[0]?.role === "assistant" ? [firstPrompt] : []),
    ...messages,
  ];
}

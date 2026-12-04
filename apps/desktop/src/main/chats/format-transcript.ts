import type { ChatMessage } from "#bridge/chats.ts";
import { formatKnowledge } from "#main/chats/message-knowledge.ts";

const roleLabels: Record<ChatMessage["role"], string> = { user: "USER", assistant: "ASSISTANT" };
const knowledgeLabel = "SHARED DOCUMENTS";

export function formatTranscript(
  messages: ReadonlyArray<ChatMessage>,
  replaceLinks: (text: string) => string,
) {
  return messages
    .flatMap(({ role, text, knowledge }) => {
      const attached = formatKnowledge(knowledge, replaceLinks);
      const line = `${roleLabels[role]}: ${replaceLinks(text).trim()}`;
      return attached === "" ? [line] : [`${knowledgeLabel}:\n${attached}`, line];
    })
    .join("\n\n");
}

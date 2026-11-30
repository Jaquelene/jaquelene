import type { ChatMessage } from "#bridge/chats.ts";
import { ChatPanel } from "#renderer/chats/chat-panel.tsx";
import { ChatUsageCard } from "#renderer/chats/chat-usage-card.tsx";
import { type ChatUsage, getContextTokens } from "#renderer/chats/chat-usage.ts";
import { ContextCard } from "#renderer/chats/context-card.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  messages: readonly ChatMessage[];
  usage: ChatUsage;
  contextLimit: number | undefined;
}

export function ChatDetails({ messages, usage, contextLimit }: Props) {
  const recorded = useStore(usage) ?? [];
  const streaming = messages.findLast(({ status }) => status === "streaming");
  const replies = recorded.filter(({ messageId }) => messageId !== streaming?.id);

  return (
    <ChatPanel>
      <ContextCard tokens={getContextTokens(messages, replies)} limit={contextLimit} />
      <ChatUsageCard replies={replies} />
    </ChatPanel>
  );
}

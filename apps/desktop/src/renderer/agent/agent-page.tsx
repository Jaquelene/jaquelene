import { useNavigate } from "@tanstack/react-router";
import { agentChatLink } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";
import type { OpenChat } from "#renderer/chats/chats.ts";

export function AgentPage({ loadedChat }: { loadedChat?: OpenChat }) {
  const chatId = loadedChat?.chat.id ?? null;
  const conversation = useAgentChat(chatId) ?? loadedChat;
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col">
      <AgentConversation
        chatId={chatId}
        conversation={conversation}
        autoFocus
        onStart={(id) => void navigate(agentChatLink(id))}
      />
    </div>
  );
}

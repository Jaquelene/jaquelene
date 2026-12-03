import { useNavigate } from "@tanstack/react-router";
import { agentChatLink } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";

export function AgentPage({ chatId }: { chatId: string | null }) {
  const conversation = useAgentChat(chatId);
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

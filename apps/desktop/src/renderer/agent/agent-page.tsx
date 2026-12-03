import { useNavigate } from "@tanstack/react-router";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";

export function AgentPage({ chatId }: { chatId: string | null }) {
  const conversation = useAgentChat(chatId);
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col">
      <AgentConversation
        chatId={chatId}
        conversation={conversation}
        onStart={(id) => void navigate({ to: "/agent/$chatId", params: { chatId: id } })}
      />
    </div>
  );
}

import { createFileRoute, redirect } from "@tanstack/react-router";
import { AgentChatTitle } from "#renderer/agent/agent-chat-title.tsx";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import { AgentPage } from "#renderer/agent/agent-page.tsx";

export const Route = createFileRoute("/agent/$chatId")({
  staticData: { title: <AgentChatTitle /> },
  beforeLoad: async ({ params: { chatId } }) => {
    await agentChats.load();
    if (!agentChats.get()?.some(({ id }) => id === chatId)) {
      throw redirect({ to: "/agent/new", replace: true });
    }
  },
  component: AgentChat,
});

function AgentChat() {
  const { chatId } = Route.useParams();
  return <AgentPage key={chatId} chatId={chatId} />;
}

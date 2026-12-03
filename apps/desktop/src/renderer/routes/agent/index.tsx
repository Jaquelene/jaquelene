import { createFileRoute } from "@tanstack/react-router";
import { newChatTitle } from "#renderer/agent/agent-chats.ts";
import { AgentPage } from "#renderer/agent/agent-page.tsx";

export const Route = createFileRoute("/agent/")({
  staticData: { title: newChatTitle },
  component: () => <AgentPage chatId={null} />,
});

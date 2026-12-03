import { createFileRoute } from "@tanstack/react-router";
import { AgentPage } from "#renderer/agent/agent-page.tsx";
import { newChatTitle } from "#renderer/agent/agent-chats.ts";

export const Route = createFileRoute("/agent/")({
  staticData: { title: newChatTitle },
  component: () => <AgentPage chatId={null} />,
});

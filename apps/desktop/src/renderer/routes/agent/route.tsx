import { createFileRoute } from "@tanstack/react-router";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import { AgentSidebar } from "#renderer/agent/agent-sidebar.tsx";

export const Route = createFileRoute("/agent")({
  staticData: { sidebar: <AgentSidebar /> },
  loader: agentChats.load,
});

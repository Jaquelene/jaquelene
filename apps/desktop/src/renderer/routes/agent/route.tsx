import { createFileRoute } from "@tanstack/react-router";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import { AgentSidebar } from "#renderer/agent/agent-sidebar.tsx";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";

export const Route = createFileRoute("/agent")({
  staticData: { sidebar: <AgentSidebar /> },
  loader: agentChats.load,
  component: SectionLayout,
});

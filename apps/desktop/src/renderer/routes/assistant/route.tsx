import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { AssistantSidebar } from "#renderer/assistant/assistant-sidebar.tsx";

export const Route = createFileRoute("/assistant")({
  staticData: { sidebar: <AssistantSidebar /> },
  loader: assistantChats.load,
  component: SectionLayout,
});

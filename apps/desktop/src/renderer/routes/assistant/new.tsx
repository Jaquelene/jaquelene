import { createFileRoute } from "@tanstack/react-router";
import { newChatTitle } from "#renderer/assistant/assistant-chats.ts";
import { AssistantPage } from "#renderer/assistant/assistant-page.tsx";

export const Route = createFileRoute("/assistant/new")({
  staticData: { title: newChatTitle, immersive: true },
  component: () => <AssistantPage />,
});

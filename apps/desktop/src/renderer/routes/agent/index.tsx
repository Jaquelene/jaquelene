import { createFileRoute, redirect } from "@tanstack/react-router";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";

export const Route = createFileRoute("/agent/")({
  beforeLoad: async () => {
    await agentChats.load();
    const chat = findRememberedItem("/agent", agentChats.get() ?? [], ({ id }) => `/agent/${id}`);
    throw chat
      ? redirect({ to: "/agent/$chatId", params: { chatId: chat.id }, replace: true })
      : redirect({ to: "/agent/new", replace: true });
  },
});

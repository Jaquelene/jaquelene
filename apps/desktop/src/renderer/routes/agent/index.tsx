import { createFileRoute, redirect } from "@tanstack/react-router";
import { agentChatLink, agentChats } from "#renderer/agent/agent-chats.ts";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";

export const Route = createFileRoute("/agent/")({
  beforeLoad: async ({ buildLocation }) => {
    await agentChats.load();
    const links = (agentChats.get() ?? []).map(({ id }) => agentChatLink(id));
    const link = findRememberedItem("/agent", links, (option) => buildLocation(option).href);
    throw redirect({ ...(link ?? { to: "/agent/new" }), replace: true });
  },
});

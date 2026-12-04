import { createFileRoute, redirect } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { assistantChatLink, assistantChats } from "#renderer/assistant/assistant-chats.ts";

export const Route = createFileRoute("/assistant/")({
  beforeLoad: async ({ buildLocation }) => {
    await assistantChats.load();
    const links = (assistantChats.get() ?? []).map(({ id }) => assistantChatLink(id));
    const link = findRememberedItem("/assistant", links, (option) => buildLocation(option).href);
    throw redirect({ ...(link ?? { to: "/assistant/new" }), replace: true });
  },
});

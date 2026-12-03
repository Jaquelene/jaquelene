import { createFileRoute, redirect } from "@tanstack/react-router";
import { AgentChatTitle } from "#renderer/agent/agent-chat-title.tsx";
import { AgentPage } from "#renderer/agent/agent-page.tsx";
import { loadChat } from "#renderer/chats/chats.ts";

export const Route = createFileRoute("/agent/$chatId")({
  staticData: { title: <AgentChatTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { chatId }, abortController: { signal } }) => {
    const loadedChat = await loadChat(chatId, signal);
    if (!loadedChat) throw redirect({ to: "/agent/new", replace: true });
    return loadedChat;
  },
  component: AgentChat,
});

function AgentChat() {
  const loadedChat = Route.useLoaderData();
  return <AgentPage key={loadedChat.chat.id} loadedChat={loadedChat} />;
}

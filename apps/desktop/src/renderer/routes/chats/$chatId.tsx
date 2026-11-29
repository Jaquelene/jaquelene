import { createFileRoute, redirect } from "@tanstack/react-router";
import { ChatPage } from "#renderer/chats/chat-page.tsx";
import { ChatTitle } from "#renderer/chats/chat-title.tsx";
import { loadChat } from "#renderer/chats/chats.ts";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/chats/$chatId")({
  staticData: { title: <ChatTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { chatId }, abortController: { signal } }) => {
    const [chat] = await Promise.all([loadChat(chatId, signal), providers.load()]);
    if (!chat) throw redirect({ to: "/", replace: true });
    return chat;
  },
  component: Chat,
});

function Chat() {
  const loadedChat = Route.useLoaderData();
  return <ChatPage key={loadedChat.chat.id} loadedChat={loadedChat} />;
}

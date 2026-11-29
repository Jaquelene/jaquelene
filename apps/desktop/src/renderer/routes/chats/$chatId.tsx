import { createFileRoute, redirect } from "@tanstack/react-router";
import { ChatPage } from "#renderer/chats/chat-page.tsx";
import { loadChat } from "#renderer/chats/chats.ts";

export const Route = createFileRoute("/chats/$chatId")({
  staticData: { title: "Chat" },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { chatId }, abortController: { signal } }) => {
    const chat = await loadChat(chatId, signal);
    if (!chat) throw redirect({ to: "/", replace: true });
    return chat;
  },
  component: Chat,
});

function Chat() {
  const loadedChat = Route.useLoaderData();
  return <ChatPage key={loadedChat.chat.id} loadedChat={loadedChat} />;
}

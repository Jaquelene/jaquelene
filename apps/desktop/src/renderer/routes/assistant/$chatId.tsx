import { createFileRoute, redirect } from "@tanstack/react-router";
import { AssistantChatTitle } from "#renderer/assistant/assistant-chat-title.tsx";
import { AssistantPage } from "#renderer/assistant/assistant-page.tsx";
import { loadChat } from "#renderer/chats/chats.ts";
import { rememberVisit } from "#renderer/visits.ts";

export const Route = createFileRoute("/assistant/$chatId")({
  staticData: { title: <AssistantChatTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { chatId }, abortController: { signal } }) => {
    const loadedChat = await loadChat(chatId, signal);
    if (!loadedChat) throw redirect({ to: "/assistant/new", replace: true });
    rememberVisit(chatId);
    return loadedChat;
  },
  component: AssistantChat,
});

function AssistantChat() {
  const loadedChat = Route.useLoaderData();
  return <AssistantPage key={loadedChat.chat.id} loadedChat={loadedChat} />;
}

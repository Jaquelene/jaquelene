import { createFileRoute, redirect } from "@tanstack/react-router";
import { AssistantChatTitle } from "#renderer/assistant/assistant-chat-title.tsx";
import { AssistantPage } from "#renderer/assistant/assistant-page.tsx";
import { liveChat } from "#renderer/chats/chats.ts";

export const Route = createFileRoute("/assistant/$chatId")({
  staticData: { title: <AssistantChatTitle />, immersive: true },
  gcTime: 0,
  loader: async ({ params: { chatId } }) => {
    const loadedChat = await liveChat(chatId).load();
    if (!loadedChat) throw redirect({ to: "/assistant/new", replace: true });
    return loadedChat;
  },
  component: AssistantChat,
});

function AssistantChat() {
  const loadedChat = Route.useLoaderData();
  return <AssistantPage key={loadedChat.chat.id} loadedChat={loadedChat} />;
}

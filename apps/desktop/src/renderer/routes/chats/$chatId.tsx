import { createFileRoute } from "@tanstack/react-router";
import { ChatPage } from "#renderer/chats/chat-page.tsx";

export const Route = createFileRoute("/chats/$chatId")({
  staticData: { title: "Chat" },
  component: Chat,
});

function Chat() {
  const { chatId } = Route.useParams();
  return <ChatPage key={chatId} chatId={chatId} />;
}

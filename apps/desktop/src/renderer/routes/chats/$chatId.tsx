import { createFileRoute, redirect } from "@tanstack/react-router";
import { ChatPage } from "#renderer/chats/chat-page.tsx";
import { ChatTitle } from "#renderer/chats/chat-title.tsx";
import { loadChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { notes } from "#renderer/notes/notes.ts";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/chats/$chatId")({
  staticData: { title: <ChatTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { chatId }, abortController: { signal } }) => {
    const [loadedChat, draft] = await Promise.all([
      loadChat(chatId, signal),
      loadDraft(chatId, signal),
      notes.load(),
      providers.load(),
    ]);
    if (!loadedChat) throw redirect({ to: "/", replace: true });
    return { loadedChat, draft };
  },
  component: Chat,
});

function Chat() {
  const { loadedChat, draft } = Route.useLoaderData();
  return <ChatPage key={loadedChat.chat.id} loadedChat={loadedChat} draft={draft} />;
}

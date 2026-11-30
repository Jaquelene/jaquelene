import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatComposer } from "#renderer/chats/chat-composer.tsx";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { notes } from "#renderer/notes/notes.ts";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/")({
  staticData: { title: "New chat" },
  preload: false,
  loader: async ({ abortController: { signal } }) => {
    const [draft] = await Promise.all([loadDraft(null, signal), notes.load(), providers.load()]);
    return draft;
  },
  component: NewChat,
});

function NewChat() {
  const navigate = Route.useNavigate();
  const draft = Route.useLoaderData();
  const modelSelection = useModelSelection();

  return (
    <div className="flex h-full flex-col justify-end">
      <ChatComposer
        draft={draft}
        modelSelection={modelSelection}
        placeholder="Start a chat…"
        onSend={async (message) => {
          const chat = await callBackend((backend) => backend.StartChat(message));
          await navigate({ to: "/chats/$chatId", params: { chatId: chat.id } });
        }}
      />
    </div>
  );
}

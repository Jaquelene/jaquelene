import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatComposer } from "#renderer/chats/chat-composer.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/")({
  staticData: { title: "New chat" },
  preload: false,
  loader: providers.load,
  component: NewChat,
});

function NewChat() {
  const navigate = Route.useNavigate();
  const modelSelection = useModelSelection();

  return (
    <div className="flex h-full flex-col justify-end">
      <ChatComposer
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

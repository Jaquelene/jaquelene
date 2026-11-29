import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { Composer } from "#renderer/chats/composer.tsx";

export const Route = createFileRoute("/")({
  staticData: { title: "New chat" },
  component: NewChat,
});

function NewChat() {
  const navigate = Route.useNavigate();

  return (
    <div className="flex h-full flex-col justify-end">
      <Composer
        placeholder="Start a chat…"
        onSend={async (message) => {
          const chat = await callBackend((backend) => backend.StartChat(message));
          await navigate({ to: "/chats/$chatId", params: { chatId: chat.id } });
        }}
      />
    </div>
  );
}

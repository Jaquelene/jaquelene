import { useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { createOpenChat } from "#renderer/chats/chats.ts";
import { Composer } from "#renderer/chats/composer.tsx";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useStore } from "#renderer/store.ts";

export function ChatPage({ chatId }: { chatId: string }) {
  const [openChat] = useState(() => createOpenChat(chatId));
  const current = useStore(openChat);
  if (!current) return null;

  const { chat, messages } = current;
  const isReplying = messages.at(-1)?.status === "streaming";

  return (
    <div className="flex h-full flex-col">
      <Transcript messages={messages} isReplying={isReplying} />
      <Composer
        placeholder="Reply…"
        chatChoice={chat.choice}
        onSend={(message) => callBackend((backend) => backend.SendMessage({ chatId, ...message }))}
        onStop={
          isReplying
            ? () => void callBackend((backend) => backend.StopReply({ chatId }))
            : undefined
        }
      />
    </div>
  );
}

import { memo } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Reply } from "#renderer/chats/reply.tsx";

export const Message = memo(function Message({ message }: { message: ChatMessage }) {
  if (message.role === "assistant") return <Reply message={message} />;

  return (
    <p className="max-w-[80%] self-end rounded-2xl bg-selected px-3.5 py-2 text-base wrap-anywhere whitespace-pre-wrap">
      {message.text}
    </p>
  );
});

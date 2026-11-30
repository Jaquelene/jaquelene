import { Markdown } from "@jaquelene/markdown";
import { memo } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Reply } from "#renderer/chats/reply.tsx";

interface Props {
  message: ChatMessage;
  isEditing?: boolean;
}

export const Message = memo(function Message({ message, isEditing = false }: Props) {
  const isReply = message.role === "assistant";
  const layout = isReply ? "-mx-3.5 -my-2" : "ml-auto w-fit max-w-[80%] chat-text";
  const background = isReply ? "" : "bg-fill";

  return (
    <div
      className={`rounded-2xl px-3.5 py-2 outline-1 -outline-offset-1 outline-dashed transition-colors ${layout} ${isEditing ? "outline-muted/60" : `outline-transparent ${background}`}`}
    >
      <div className={`transition-opacity ${isEditing ? "opacity-50" : ""}`}>
        {isReply ? <Reply message={message} /> : <Markdown text={message.text} />}
      </div>
    </div>
  );
});

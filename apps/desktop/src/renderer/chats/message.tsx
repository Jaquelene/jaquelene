import { Markdown } from "@jaquelene/markdown";
import { memo } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Reply } from "#renderer/chats/reply.tsx";
import { renderNoteLink } from "#renderer/notes/note-link.tsx";

export const Message = memo(function Message({ message }: { message: ChatMessage }) {
  if (message.role === "assistant") return <Reply message={message} />;

  return (
    <div className="ml-auto w-fit max-w-[80%] rounded-2xl bg-fill px-3.5 py-2 chat-text">
      <Markdown text={message.text} renderLink={renderNoteLink} />
    </div>
  );
});

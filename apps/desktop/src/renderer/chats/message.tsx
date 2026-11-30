import { Markdown } from "@jaquelene/markdown";
import type { ReactNode } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Reply } from "#renderer/chats/reply.tsx";
import { renderNoteLink } from "#renderer/notes/note-link.tsx";

interface Props {
  message: ChatMessage;
  actions?: ReactNode;
}

export function Message({ message, actions }: Props) {
  if (message.role === "assistant") {
    return (
      <div className="pb-chat-turn">
        <div className="group/message relative">
          <Reply key={message.id} message={message} />
          <div className="absolute top-full right-0 -left-1 pt-2">{actions}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-chat-prompt">
      <div className="group/message relative">
        <div className="ml-auto w-fit max-w-[80%] rounded-2xl bg-fill px-3.5 py-2 chat-text">
          <Markdown text={message.text} renderLink={renderNoteLink} />
        </div>
        <div className="absolute inset-x-0 top-full flex justify-end pt-2">{actions}</div>
      </div>
    </div>
  );
}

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
    <div className="group/message pb-chat-line">
      <div className="relative ml-auto w-fit max-w-[80%] rounded-2xl bg-fill px-3.5 py-2">
        <div className="chat-text">
          <Markdown text={message.text} renderLink={renderNoteLink} />
        </div>
        <div className="absolute right-full bottom-2 flex h-chat-line items-center pr-1">
          {actions}
        </div>
      </div>
    </div>
  );
}

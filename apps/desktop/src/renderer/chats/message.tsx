import { Markdown } from "@jaquelene/markdown";
import type { ReactNode } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Reply } from "#renderer/chats/reply.tsx";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

interface Props {
  message: ChatMessage;
  actions?: ReactNode;
}

export function Message({ message, actions }: Props) {
  const isPrompt = message.role === "user";

  return (
    <div className={isPrompt ? "pb-chat-prompt" : "pb-chat-turn"}>
      <div className="group/message relative">
        {isPrompt ? (
          <div className="ml-auto w-fit max-w-[80%] rounded-2xl bg-bubble px-3.5 py-2 chat-text">
            <Markdown text={message.text} renderLink={renderDocumentLink} />
          </div>
        ) : (
          <Reply key={message.id} message={message} />
        )}
        <div
          className={`absolute top-full right-0 pt-2 ${isPrompt ? "left-0 flex justify-end" : "-left-1"}`}
        >
          {actions}
        </div>
      </div>
    </div>
  );
}

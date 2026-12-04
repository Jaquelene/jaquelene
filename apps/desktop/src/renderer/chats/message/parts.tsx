import { Markdown } from "@jaquelene/markdown";
import { createContext, type ReactNode, use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { ImageTiles } from "#renderer/assets/image-tiles.tsx";
import { KnowledgeChips } from "#renderer/chats/knowledge-chips.tsx";
import { CopyButton, renderCopyCodeButton } from "#renderer/chats/message/action-button.tsx";
import { MessageTime } from "#renderer/chats/message/message-time.tsx";
import { ReplyContent } from "#renderer/chats/message/reply.tsx";
import { findReusedKnowledge, TranscriptMessages } from "#renderer/chats/reused-knowledge.ts";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

const MessageContext = createContext<ChatMessage | null>(null);

function useMessage() {
  const message = use(MessageContext);
  if (!message) throw new Error("Message parts must be rendered inside Message.Root");
  return message;
}

interface RootProps {
  message: ChatMessage;
  children: ReactNode;
}

export function Root({ message, children }: RootProps) {
  return (
    <MessageContext value={message}>
      <div className={message.role === "user" ? "pb-chat-prompt" : "pb-chat-turn"}>
        <div className="group/message relative">{children}</div>
      </div>
    </MessageContext>
  );
}

export function Prompt() {
  const message = useMessage();
  const { text, imageIds, knowledge } = message;
  const reused = findReusedKnowledge(use(TranscriptMessages), message);

  return (
    <>
      <KnowledgeChips knowledge={knowledge} reused={reused} align="end" />
      <div className="ml-auto grid w-fit max-w-[80%] justify-items-end gap-2">
        <ImageTiles
          imageIds={imageIds}
          label="Attached images"
          isNumbered
          className="justify-end"
        />
        {text !== "" && (
          <div className="rounded-2xl bg-bubble px-3.5 py-2 chat-text">
            <Markdown
              text={text}
              renderLink={renderDocumentLink}
              renderCodeAction={renderCopyCodeButton}
            />
          </div>
        )}
      </div>
    </>
  );
}

export function Reply() {
  const message = useMessage();
  return (
    <>
      <KnowledgeChips knowledge={message.knowledge} align="start" />
      <ReplyContent key={message.id} message={message} />
    </>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  const { role, status } = useMessage();

  return (
    status !== "streaming" && (
      <div
        className={`absolute top-full right-0 pt-2 ${role === "user" ? "left-0 flex justify-end" : "-left-1"}`}
      >
        <div className="flex items-center gap-1 text-muted opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100">
          {children}
        </div>
      </div>
    )
  );
}

export function Copy() {
  const { text } = useMessage();
  return (
    text !== "" && (
      <CopyButton
        copy={() => navigator.clipboard.writeText(text)}
        failure="Couldn’t copy the message"
      />
    )
  );
}

export function Time() {
  return <MessageTime {...useMessage()} />;
}

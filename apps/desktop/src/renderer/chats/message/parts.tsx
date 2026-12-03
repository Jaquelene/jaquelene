import Copy01Icon from "@hugeicons-pro/core-stroke-rounded/Copy01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { Markdown } from "@jaquelene/markdown";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { ActionButton } from "#renderer/chats/message/action-button.tsx";
import { ReplyContent } from "#renderer/chats/message/reply.tsx";
import { fullTime, Timestamp, useShortTime } from "#renderer/chats/timestamp.tsx";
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
  const { text } = useMessage();

  return (
    <div className="ml-auto w-fit max-w-[80%] rounded-2xl bg-bubble px-3.5 py-2 chat-text">
      <Markdown text={text} renderLink={renderDocumentLink} />
    </div>
  );
}

export function Reply() {
  const message = useMessage();
  return <ReplyContent key={message.id} message={message} />;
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

const copiedFor = 1500;

export function Copy() {
  const { text } = useMessage();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), copiedFor);
    return () => clearTimeout(timer);
  }, [isCopied]);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
  }

  return (
    text !== "" && (
      <ActionButton
        label={isCopied ? "Copied" : "Copy"}
        icon={isCopied ? Tick02Icon : Copy01Icon}
        onClick={copy}
      />
    )
  );
}

export function Time() {
  const { createdAt } = useMessage();

  return (
    <Timestamp
      at={createdAt}
      tooltip={fullTime.format(createdAt)}
      className="px-1 text-xs tabular-nums"
    >
      {useShortTime(createdAt)}
    </Timestamp>
  );
}

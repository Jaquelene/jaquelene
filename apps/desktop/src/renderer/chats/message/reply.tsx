import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Markdown } from "@jaquelene/markdown";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { type ReactNode, use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { useChatDisplay } from "#renderer/chats/chat-display.tsx";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { Steps } from "#renderer/chats/message/steps.tsx";
import { useIsQuiet } from "#renderer/chats/use-is-quiet.ts";
import { useRevealedText } from "#renderer/chats/use-revealed-text.ts";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

export function ReplyContent({ message }: { message: ChatMessage }) {
  const { id, status, text, error } = message;
  const thinking = useChatDisplay().showThinking ? message.thinking : "";
  const isStreaming = status === "streaming";
  const isUnfinished = status !== "complete";
  const isThinking = isStreaming && thinking !== "" && text === "";
  const isUsingTool = isStreaming && message.steps.some(({ status }) => status === "running");

  return (
    <div className="flex flex-col gap-chat-block chat-text">
      {thinking && (
        <Thinking id={id} isActive={isThinking}>
          <RevealedText text={thinking} isUnfinished={isUnfinished} />
        </Thinking>
      )}
      {message.steps.length > 0 && (
        <Steps id={id} steps={message.steps} isStreaming={isStreaming} />
      )}
      {text && (
        <RevealedText
          text={text}
          isUnfinished={isUnfinished}
          className="[&>pre]:-mx-chat-gutter [&>pre]:px-chat-gutter"
        />
      )}
      {isStreaming && !isThinking && !isUsingTool && <Pause text={text} />}
      {status === "stopped" && (
        <p className="cursor-default font-sans text-sm text-muted select-none">Stopped</p>
      )}
      {error && <p className="font-sans text-sm text-danger">{error}</p>}
    </div>
  );
}

const openThinkingIds = new Set<string>();

interface ThinkingProps {
  id: string;
  isActive: boolean;
  children: ReactNode;
}

function Thinking({ id, isActive, children }: ThinkingProps) {
  const holdTranscript = use(HoldTranscriptContext);

  function changeOpen(isOpen: boolean) {
    holdTranscript();
    if (isOpen) openThinkingIds.add(id);
    else openThinkingIds.delete(id);
  }

  return (
    <Collapsible.Root defaultOpen={openThinkingIds.has(id)} onOpenChange={changeOpen}>
      <Collapsible.Trigger className="-ml-1.5 text-muted">
        {isActive ? <ThinkingLabel /> : "Thought"}
        <HugeiconsIcon icon={ArrowRight01Icon} />
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <div className="mt-2 border-l border-edge pl-3 text-muted">{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

function ThinkingLabel() {
  return <span className="w-fit cursor-default shimmer-text select-none">Thinking…</span>;
}

function Pause({ text }: { text: string }) {
  const isQuiet = useIsQuiet(text);
  return text === "" || isQuiet ? <ThinkingLabel /> : null;
}

interface RevealedTextProps {
  text: string;
  isUnfinished: boolean;
  className?: string;
}

function RevealedText({ text, isUnfinished, className }: RevealedTextProps) {
  const revealed = useRevealedText(text);
  return (
    <Markdown
      className={className}
      text={revealed}
      isUnfinished={isUnfinished || revealed !== text}
      renderLink={renderDocumentLink}
    />
  );
}

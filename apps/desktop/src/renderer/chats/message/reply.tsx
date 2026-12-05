import { Markdown } from "@jaquelene/markdown";
import type { ChatMessage } from "#bridge/chats.ts";
import { isStepRunning, isThought } from "#bridge/steps.ts";
import { useChatDisplay } from "#renderer/chats/chat-display.tsx";
import { renderCopyCodeButton } from "#renderer/chats/message/action-button.tsx";
import { GeneratedImages } from "#renderer/chats/message/generated-images.tsx";
import { Steps } from "#renderer/chats/message/steps.tsx";
import { useIsQuiet } from "#renderer/chats/use-is-quiet.ts";
import { useRevealedText } from "#renderer/chats/use-revealed-text.ts";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

const endings: Partial<Record<ChatMessage["status"], string>> = {
  stopped: "Stopped",
  interrupted: "Interrupted",
};

export function ReplyContent({ message }: { message: ChatMessage }) {
  const { id, status, text, error } = message;
  const ending = endings[status];
  const { showThinking } = useChatDisplay();
  const steps = showThinking ? message.steps : message.steps.filter((step) => !isThought(step));
  const isStreaming = status === "streaming";
  const isUnfinished = status !== "complete";
  const isWorking = isStreaming && steps.some(isStepRunning);

  return (
    <div className="flex flex-col gap-chat-block chat-text">
      {steps.length > 0 && <Steps id={id} steps={steps} isStreaming={isStreaming} />}
      <GeneratedImages steps={message.steps} isStreaming={isStreaming} />
      {text && (
        <RevealedText
          text={text}
          isUnfinished={isUnfinished}
          className="[&>pre]:-mx-chat-gutter [&>pre]:px-chat-gutter"
        />
      )}
      {isStreaming && !isWorking && <Pause text={text} />}
      {ending && <p className="font-sans text-sm text-muted select-none">{ending}</p>}
      {error && <p className="font-sans text-sm text-danger">{error}</p>}
    </div>
  );
}

function ThinkingLabel() {
  return <span className="w-fit shimmer-text select-none">Thinking…</span>;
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
      renderCodeAction={renderCopyCodeButton}
    />
  );
}

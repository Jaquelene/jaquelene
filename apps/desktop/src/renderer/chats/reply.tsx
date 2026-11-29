import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { showThinking } from "#renderer/chats/show-thinking.ts";
import { useIsQuiet } from "#renderer/chats/use-is-quiet.ts";
import { useRevealedText } from "#renderer/chats/use-revealed-text.ts";
import { useStore } from "#renderer/store.ts";

export function Reply({ message }: { message: ChatMessage }) {
  const { id, status, text, error } = message;
  const thinking = useStore(showThinking) ? message.thinking : "";
  const isStreaming = status === "streaming";
  const isThinking = isStreaming && thinking !== "" && text === "";

  return (
    <div className="flex flex-col gap-2 text-base">
      {thinking && <Thinking id={id} text={thinking} isActive={isThinking} />}
      {text && <RevealedText text={text} />}
      {isStreaming && !isThinking && <Pause text={text} />}
      {status === "stopped" && <p className="text-xs text-muted">Stopped</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

const openThinkingIds = new Set<string>();

interface ThinkingProps {
  id: string;
  text: string;
  isActive: boolean;
}

function Thinking({ id, text, isActive }: ThinkingProps) {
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
        <div className="mt-2 border-l border-edge pl-3 text-muted">
          <RevealedText text={text} />
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

function ThinkingLabel() {
  return <span className="w-fit shimmer-text">Thinking…</span>;
}

function Pause({ text }: { text: string }) {
  const isQuiet = useIsQuiet(text);
  return text === "" || isQuiet ? <ThinkingLabel /> : null;
}

function RevealedText({ text }: { text: string }) {
  return <p className="wrap-anywhere whitespace-pre-wrap">{useRevealedText(text)}</p>;
}

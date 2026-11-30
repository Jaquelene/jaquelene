import { useVirtualizer } from "@tanstack/react-virtual";
import { type CSSProperties, type ReactNode, useCallback, useEffect, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { useChatScroll } from "#renderer/chats/chat-layout.tsx";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";

const estimatedMessageHeight = 168;
const startSpace = 32;
const endThreshold = 48;

interface Props {
  messages: readonly ChatMessage[];
  isReplying: boolean;
  renderMessage: (message: ChatMessage) => ReactNode;
}

export function Transcript({ messages, isReplying, renderMessage }: Props) {
  const { viewport, footerHeight } = useChatScroll();
  const lastId = messages.at(-1)?.id;
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;
  const [heldAtId, setHeldAtId] = useState<string>();

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => viewport,
    getItemKey: (index) => messages[index]?.versionIds[0] ?? index,
    estimateSize: () => estimatedMessageHeight,
    paddingStart: startSpace,
    paddingEnd: footerHeight,
    overscan: 4,
    anchorTo: heldAtId === lastId ? "start" : "end",
    followOnAppend: true,
    scrollEndThreshold: endThreshold,
  });

  useEffect(() => virtualizer.scrollToEnd(), [virtualizer, lastPromptId]);

  const hold = useCallback(() => {
    if (!isReplying) setHeldAtId(lastId);
  }, [isReplying, lastId]);

  const style: CSSProperties & Record<"--footer-height", string> = {
    height: virtualizer.getTotalSize(),
    "--footer-height": `${footerHeight}px`,
  };

  return (
    <HoldTranscriptContext value={hold}>
      <div className="chat-column select-text">
        <div
          className="relative mx-chat-gutter [&_:is(a,button)]:scroll-mb-(--footer-height)"
          style={style}
        >
          {virtualizer.getVirtualItems().map(({ key, index, start }) => {
            const message = messages[index];
            return (
              message && (
                <div
                  key={key}
                  ref={virtualizer.measureElement}
                  data-index={index}
                  className="absolute inset-x-0 top-0"
                  style={{ transform: `translateY(${start}px)` }}
                >
                  {renderMessage(message)}
                </div>
              )
            );
          })}
        </div>
      </div>
    </HoldTranscriptContext>
  );
}

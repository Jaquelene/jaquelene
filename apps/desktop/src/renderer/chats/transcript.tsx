import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { messageGap } from "#renderer/chats/message-gap.ts";
import { Message } from "#renderer/chats/message.tsx";

const estimatedMessageHeight = 120;
const edgeSpace = 32;
const endThreshold = 48;

interface Props {
  messages: readonly ChatMessage[];
  isReplying: boolean;
  latestActions: ReactNode;
}

export function Transcript({ messages, isReplying, latestActions }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scrollId] = useState(() => crypto.randomUUID());
  const lastId = messages.at(-1)?.id;
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;
  const [heldAtId, setHeldAtId] = useState<string>();

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => viewport.current,
    getItemKey: (index) => messages[index]?.versionIds[0] ?? index,
    estimateSize: () => estimatedMessageHeight,
    gap: messageGap,
    paddingStart: edgeSpace,
    paddingEnd: edgeSpace,
    overscan: 4,
    anchorTo: heldAtId === lastId ? "start" : "end",
    followOnAppend: true,
    scrollEndThreshold: endThreshold,
  });

  useEffect(() => virtualizer.scrollToEnd(), [virtualizer, lastPromptId]);

  const hold = useCallback(() => {
    if (!isReplying) setHeldAtId(lastId);
  }, [isReplying, lastId]);

  return (
    <ScrollArea
      ref={viewport}
      data-scroll-restoration-id={scrollId}
      className="flex-1 select-text"
      contentClassName="chat-column"
    >
      <HoldTranscriptContext value={hold}>
        <div className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map(({ key, index, start }) => {
            const message = messages[index];
            return (
              message && (
                <div
                  key={key}
                  ref={virtualizer.measureElement}
                  data-index={index}
                  className="group/message absolute inset-x-0 top-0"
                  style={{ transform: `translateY(${start}px)` }}
                >
                  <Message key={message.id} message={message} />
                  {index === messages.length - 1 && latestActions}
                </div>
              )
            );
          })}
        </div>
      </HoldTranscriptContext>
    </ScrollArea>
  );
}

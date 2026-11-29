import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { messageGap } from "#renderer/chats/message-gap.ts";
import { keepRendered } from "#renderer/keep-rendered.ts";

const estimatedMessageHeight = 120;
const edgeSpace = 32;
const endThreshold = 48;

interface Props {
  messages: readonly ChatMessage[];
  isReplying: boolean;
  editingId: string | undefined;
  renderMessage: (message: ChatMessage) => ReactNode;
}

export function Transcript({ messages, isReplying, editingId, renderMessage }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scrollId] = useState(() => crypto.randomUUID());
  const lastId = messages.at(-1)?.id;
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;
  const editingIndex = messages.findIndex(({ id }) => id === editingId);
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
    rangeExtractor: editingIndex === -1 ? defaultRangeExtractor : keepRendered(editingIndex),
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
                  {renderMessage(message)}
                </div>
              )
            );
          })}
        </div>
      </HoldTranscriptContext>
    </ScrollArea>
  );
}

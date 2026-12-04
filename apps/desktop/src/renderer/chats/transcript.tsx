import { useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, use, useCallback, useEffect, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { ChatViewportContext } from "#renderer/chats/chat-scroll-area.tsx";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { formatMoment, hour, startOfDay, useToday } from "#renderer/format-time.ts";

const estimatedMessageHeight = 168;
const startSpace = 32;
const endThreshold = 48;

function isAfterBreak(message: ChatMessage, previous: ChatMessage | undefined) {
  if (!previous) return true;
  const previousEnd = previous.endedAt ?? previous.createdAt;
  const gap = message.createdAt - previousEnd;
  return gap >= hour || (gap > 0 && startOfDay(message.createdAt) !== startOfDay(previousEnd));
}

function TimeBreak({ at }: { at: number }) {
  return (
    <p className="pb-chat-prompt text-center font-sans text-sm text-muted tabular-nums select-none">
      {formatMoment(at, useToday())}
    </p>
  );
}

interface Props {
  messages: readonly ChatMessage[];
  isReplying: boolean;
  renderMessage: (message: ChatMessage) => ReactNode;
  onReachStart?: () => void;
}

export function Transcript({ messages, isReplying, renderMessage, onReachStart }: Props) {
  const viewport = use(ChatViewportContext);
  const lastId = messages.at(-1)?.id;
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;
  const [heldAtId, setHeldAtId] = useState<string>();

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => viewport,
    getItemKey: (index) => messages[index]?.versionIds[0] ?? index,
    estimateSize: () => estimatedMessageHeight,
    paddingStart: startSpace,
    overscan: 4,
    anchorTo: !lastPromptId || heldAtId === lastId ? "start" : "end",
    followOnAppend: true,
    scrollEndThreshold: endThreshold,
  });

  useEffect(() => {
    if (lastPromptId) virtualizer.scrollToEnd();
  }, [virtualizer, lastPromptId]);

  const reachesStart =
    virtualizer.scrollDirection === "backward" && virtualizer.getVirtualItems()[0]?.index === 0;

  useEffect(() => {
    if (reachesStart) onReachStart?.();
  }, [reachesStart, onReachStart]);

  const hold = useCallback(() => {
    if (!isReplying) setHeldAtId(lastId);
  }, [isReplying, lastId]);

  return (
    <HoldTranscriptContext value={hold}>
      <div className="chat-column select-text">
        <div className="relative mx-chat-gutter" style={{ height: virtualizer.getTotalSize() }}>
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
                  {isAfterBreak(message, messages[index - 1]) && (
                    <TimeBreak at={message.createdAt} />
                  )}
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

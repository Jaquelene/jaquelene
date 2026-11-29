import { useEffect, useRef } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";
import { Message } from "#renderer/chats/message.tsx";

interface Props {
  messages: readonly ChatMessage[];
  isReplying: boolean;
}

export function Transcript({ messages, isReplying }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [lastPromptId]);

  function hold() {
    if (!isReplying && scroller.current?.scrollTop === 0) scroller.current.scrollTop = -1;
  }

  return (
    <div ref={scroller} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
      <HoldTranscriptContext value={hold}>
        <div className="mx-auto mb-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-8">
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
        </div>
      </HoldTranscriptContext>
    </div>
  );
}

import { useEffect, useRef } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { Message } from "#renderer/chats/message.tsx";

export function Transcript({ messages }: { messages: readonly ChatMessage[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const lastPromptId = messages.findLast(({ role }) => role === "user")?.id;

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [lastPromptId]);

  return (
    <div ref={scroller} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
      <div className="mx-auto mb-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-8">
        {messages.map((message) => (
          <Message key={message.id} message={message} />
        ))}
      </div>
    </div>
  );
}

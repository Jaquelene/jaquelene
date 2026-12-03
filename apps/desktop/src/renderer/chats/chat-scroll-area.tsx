import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type ComponentProps, useState } from "react";
import { ChatViewportContext } from "#renderer/chats/chat-viewport.ts";

type Props = Omit<ComponentProps<typeof ScrollArea>, "ref">;

export function ChatScrollArea({ children, ...props }: Props) {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);

  return (
    <ScrollArea {...props} ref={setViewport}>
      {viewport && <ChatViewportContext value={viewport}>{children}</ChatViewportContext>}
    </ScrollArea>
  );
}

import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Schema } from "effect";
import { type ReactNode, useState } from "react";
import { ChatViewportContext } from "#renderer/chats/chat-viewport.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";

const openPreference = createPreference("chat.panel", Schema.Boolean, false);

interface Props {
  footer: ReactNode;
  details: ReactNode;
  children: ReactNode;
}

export function ChatLayout({ footer, details, children }: Props) {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [scrollId] = useState(() => crypto.randomUUID());

  return (
    <SidePanelLayout
      label="Chat details"
      openPreference={openPreference}
      contentWidth="w-chat-page"
      details={details}
    >
      {(inset) => (
        <ScrollArea
          ref={setViewport}
          data-scroll-restoration-id={scrollId}
          className="h-full"
          contentClassName={inset}
          footer={<div className={inset}>{footer}</div>}
        >
          {viewport && <ChatViewportContext value={viewport}>{children}</ChatViewportContext>}
        </ScrollArea>
      )}
    </SidePanelLayout>
  );
}

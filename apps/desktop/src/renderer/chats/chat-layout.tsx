import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Schema } from "effect";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { ChatPanel } from "#renderer/chats/chat-panel.tsx";
import { ChatViewportContext } from "#renderer/chats/chat-viewport.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

const panelPreference = createPreference("chat.panel", Schema.Boolean, false);

interface Props {
  footer: ReactNode;
  details: ReactNode;
  children: ReactNode;
}

export function ChatLayout({ footer, details, children }: Props) {
  const page = useRef<HTMLDivElement>(null);
  const requiredSpace = useRef<HTMLDivElement>(null);
  const [panelFits, setPanelFits] = useState<boolean>();
  const [isPanelOpen, setPanelOpen] = usePreference(panelPreference);
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [scrollId] = useState(() => crypto.randomUUID());
  const inset = `transition-[padding] duration-200 ease-out ${panelFits && isPanelOpen ? "pr-chat-inset" : ""}`;

  useLayoutEffect(() => {
    const { current: available } = page;
    const { current: required } = requiredSpace;
    if (!available || !required) return;

    const measure = () => setPanelFits(required.offsetWidth <= available.offsetWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(available);
    observer.observe(required);
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={page} className="relative h-full overflow-hidden">
      <div ref={requiredSpace} className="invisible absolute w-chat-with-panel" />
      {panelFits !== undefined && (
        <>
          <ScrollArea
            ref={setViewport}
            data-entrance="stage"
            data-scroll-restoration-id={scrollId}
            className="h-full"
            contentClassName={inset}
            footer={<div className={inset}>{footer}</div>}
          >
            {viewport && <ChatViewportContext value={viewport}>{children}</ChatViewportContext>}
          </ScrollArea>
          <ChatPanel fits={panelFits} isOpen={isPanelOpen} onOpenChange={setPanelOpen}>
            {details}
          </ChatPanel>
        </>
      )}
    </div>
  );
}

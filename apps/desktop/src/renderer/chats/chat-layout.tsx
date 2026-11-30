import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Schema } from "effect";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ChatPanel } from "#renderer/chats/chat-panel.tsx";
import { observeSize } from "#renderer/observe-size.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

const panelPreference = createPreference("chat.panel", Schema.Boolean, false);

const layer = "col-start-1 row-start-1";
const edgeFade =
  "pointer-events-none absolute inset-x-0 h-8 from-surface opacity-0 transition-opacity";

interface ChatScroll {
  viewport: HTMLElement;
  footerHeight: number;
}

const ChatScrollContext = createContext<ChatScroll | null>(null);

export function useChatScroll() {
  const scroll = use(ChatScrollContext);
  if (!scroll) throw new Error("The transcript must be rendered inside ChatLayout");
  return scroll;
}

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
  const [scrollId] = useState(() => crypto.randomUUID());
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const inset = `transition-[padding] duration-200 ease-out ${panelFits && isPanelOpen ? "pr-chat-panel" : ""}`;

  useLayoutEffect(() => {
    const { current: available } = page;
    const { current: required } = requiredSpace;
    if (!available || !required) return;
    return observeSize([available, required], () =>
      setPanelFits(required.offsetWidth <= available.offsetWidth),
    );
  }, []);

  const footerRef = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    return observeSize([element], () => setFooterHeight(element.offsetHeight));
  }, []);

  return (
    <div ref={page} className="relative h-full overflow-hidden">
      <div
        ref={requiredSpace}
        className="invisible absolute w-[calc(var(--spacing-chat-column)+--spacing(8)+var(--spacing-chat-panel))]"
      />
      {panelFits !== undefined && (
        <ScrollArea
          ref={setViewport}
          fade={false}
          data-scroll-restoration-id={scrollId}
          className="group/chat h-full hide-edge-pixels"
          contentClassName="grid min-h-full grid-cols-1 overflow-x-clip"
        >
          <div className={`${layer} ${inset}`}>
            {viewport && (
              <ChatScrollContext value={{ viewport, footerHeight }}>{children}</ChatScrollContext>
            )}
          </div>
          <div className={`${layer} pointer-events-none sticky top-0 self-start`}>
            <div
              className={`${edgeFade} bg-linear-to-b group-data-overflow-y-start/chat:opacity-100`}
            />
          </div>
          <div ref={footerRef} className={`${layer} ${inset} sticky bottom-0 self-end bg-surface`}>
            <div
              className={`${edgeFade} bottom-full bg-linear-to-t group-data-overflow-y-end/chat:opacity-100`}
            />
            {footer}
          </div>
          <ChatPanel
            fits={panelFits}
            isOpen={isPanelOpen}
            onOpenChange={setPanelOpen}
            className={`${layer} sticky top-0 self-start justify-self-end`}
          >
            {details}
          </ChatPanel>
        </ScrollArea>
      )}
    </div>
  );
}

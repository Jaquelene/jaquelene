import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { ResizeHandle } from "@jaquelene/ui/resize-handle";
import { CatchBoundary } from "@tanstack/react-router";
import { Schema } from "effect";
import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { LoadError } from "#renderer/app-shell/load-error.tsx";
import { useAssistantHost } from "#renderer/assistant/assistant-host.ts";
import { AssistantPanel } from "#renderer/assistant/assistant-panel.tsx";
import { type Attachment, attachmentKey } from "#renderer/assistant/attachment.ts";
import { assistantShortcut } from "#renderer/assistant/use-assistant-shortcut.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { createPreference, useLocalPreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

const assistantWidth = { min: 320, max: 640, default: 384 };
const assistantWidthProperty = "--assistant-pane-width";
const assistantOpenPreference = createPreference("assistant.pane", Schema.Boolean, false);
const assistantWidthPreference = createPreference(
  "assistant.paneWidth",
  Schema.Number,
  assistantWidth.default,
);
const motion = "duration-200 ease-out in-data-resizing:transition-none";

interface Sizes {
  readonly available: number;
  readonly content: number;
  readonly details: number;
}

interface Props {
  label: string;
  openPreference: Store<boolean>;
  contentWidth: string;
  details: ReactNode;
  attachment: Attachment;
  children: (inset: string) => ReactNode;
}

export function SidePanelLayout({
  label,
  openPreference,
  contentWidth,
  details,
  attachment,
  children,
}: Props) {
  const detailsId = useId();
  const assistantId = useId();
  const page = useRef<HTMLDivElement>(null);
  const contentSpace = useRef<HTMLDivElement>(null);
  const detailsSpace = useRef<HTMLDivElement>(null);
  const composer = useRef<Composer.Handle>(null);
  const [sizes, setSizes] = useState<Sizes>();
  const [width, setWidth] = useLocalPreference(assistantWidthPreference);
  const [focusesAssistant, setFocusesAssistant] = useState(false);

  const [isAssistantOpen, setAssistantOpen] = useLocalPreference(assistantOpenPreference);
  const detailsDocks =
    sizes !== undefined &&
    sizes.available - (isAssistantOpen ? width : 0) >= sizes.content + sizes.details;
  const [isDetailsPinned, setDetailsPinned] = useLocalPreference(openPreference);
  const [isDetailsFloating, setDetailsFloating] = useState(false);
  const isDetailsOpen = detailsDocks ? isDetailsPinned : isDetailsFloating;
  const setDetailsOpen = detailsDocks ? setDetailsPinned : setDetailsFloating;
  const detailsInsets = detailsDocks && isDetailsOpen;

  const [hasOpenedAssistant, setHasOpenedAssistant] = useState(isAssistantOpen);
  if (isAssistantOpen && !hasOpenedAssistant) setHasOpenedAssistant(true);

  useLayoutEffect(() => {
    const { current: available } = page;
    const { current: content } = contentSpace;
    const { current: detailsInset } = detailsSpace;
    if (!available || !content || !detailsInset) return;

    const measure = () => {
      const next = {
        available: available.offsetWidth,
        content: content.offsetWidth,
        details: detailsInset.offsetWidth,
      };
      setSizes((current) =>
        current?.available === next.available &&
        current.content === next.content &&
        current.details === next.details
          ? current
          : next,
      );
    };
    const observer = new ResizeObserver(measure);
    for (const element of [available, content, detailsInset]) observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  function toggleAssistant() {
    if (isAssistantOpen) return setAssistantOpen(false);
    flushSync(() => {
      setAssistantOpen(true);
      setFocusesAssistant(true);
    });
    composer.current?.focus();
  }

  useAssistantHost(toggleAssistant);

  const assistantKey = attachmentKey(attachment.target);
  const assistantInset = isAssistantOpen ? `var(${assistantWidthProperty})` : "0px";
  const style: CSSProperties & Record<`--${string}`, string> = {
    [assistantWidthProperty]: `${width}px`,
    "--assistant-inset": assistantInset,
    "--side-panels-inset": `calc(${assistantInset} + ${detailsInsets ? "var(--spacing-side-panel-inset)" : "0px"})`,
  };

  return (
    <div ref={page} style={style} className="relative h-full overflow-hidden">
      <div ref={contentSpace} className={`invisible absolute ${contentWidth}`} />
      <div ref={detailsSpace} className="invisible absolute w-side-panel-inset" />
      {sizes && (
        <>
          {children(`pr-(--side-panels-inset) transition-[padding] ${motion}`)}
          <HeaderActions>
            <SidePanelToggle
              label={label}
              icon={PanelRightIcon}
              aria-controls={detailsId}
              aria-expanded={isDetailsOpen}
              onClick={() => setDetailsOpen(!isDetailsOpen)}
            />
            <SidePanelToggle
              label="Assistant"
              icon={Navigation03Icon}
              shortcut={assistantShortcut}
              aria-controls={assistantId}
              aria-expanded={isAssistantOpen}
              onClick={toggleAssistant}
            />
          </HeaderActions>
          <aside
            id={detailsId}
            aria-label={label}
            inert={!isDetailsOpen}
            className={`pointer-events-none absolute top-3 right-[calc(var(--assistant-inset)+var(--spacing)*3)] z-10 grid w-side-panel gap-2 transition-[right,translate] ${motion} [&_button]:pointer-events-auto ${isDetailsOpen ? "" : "translate-x-side-panel-inset"}`}
          >
            {details}
          </aside>
          <aside
            id={assistantId}
            aria-label="Assistant"
            inert={!isAssistantOpen}
            className={`absolute inset-y-0 right-0 z-20 flex w-(--assistant-pane-width) max-w-full flex-col transition-transform ${motion} ${isAssistantOpen ? "" : "translate-x-full"} border-l border-line bg-(--current-surface)`}
          >
            {hasOpenedAssistant && (
              <CatchBoundary
                getResetKey={() => assistantKey}
                errorComponent={({ error, reset }) => (
                  <LoadError label="Couldn’t open the assistant" error={error} onRetry={reset} />
                )}
              >
                <AssistantPanel
                  key={assistantKey}
                  composer={composer}
                  attachment={attachment}
                  autoFocus={focusesAssistant}
                />
              </CatchBoundary>
            )}
            <ResizeHandle
              label="Resize assistant"
              edge="left"
              target={page}
              property={assistantWidthProperty}
              value={width}
              min={assistantWidth.min}
              max={assistantWidth.max}
              defaultValue={assistantWidth.default}
              onChange={setWidth}
            />
          </aside>
        </>
      )}
    </div>
  );
}

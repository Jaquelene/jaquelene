import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import SlidersHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/SlidersHorizontalIcon";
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
import { assistantIcon } from "#renderer/assistant/assistant-icon.ts";
import { AssistantPanel } from "#renderer/assistant/assistant-panel.tsx";
import { type Attachment, attachmentKey } from "#renderer/assistant/attachment.ts";
import { assistantShortcut } from "#renderer/assistant/use-assistant-shortcut.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { createPreference, useLocalPreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

const PaneView = Schema.Literals(["assistant", "settings"]);
type PaneView = typeof PaneView.Type;

const paneWidth = { min: 320, max: 640, default: 384 };
const paneWidthProperty = "--pane-width";
const paneOpenPreference = createPreference("sidePane.open", Schema.Boolean, false);
const paneViewPreference = createPreference("sidePane.view", PaneView, "assistant");
const paneWidthPreference = createPreference("sidePane.width", Schema.Number, paneWidth.default);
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
  settings?: { label: string; content: ReactNode };
  attachment: Attachment;
  children: (inset: string) => ReactNode;
}

export function SidePanelLayout({
  label,
  openPreference,
  contentWidth,
  details,
  settings,
  attachment,
  children,
}: Props) {
  const detailsId = useId();
  const paneId = useId();
  const page = useRef<HTMLDivElement>(null);
  const contentSpace = useRef<HTMLDivElement>(null);
  const detailsSpace = useRef<HTMLDivElement>(null);
  const composer = useRef<Composer.Handle>(null);
  const [sizes, setSizes] = useState<Sizes>();
  const [width, setWidth] = useLocalPreference(paneWidthPreference);
  const [focusesAssistant, setFocusesAssistant] = useState(false);

  const [isPaneOpen, setPaneOpen] = useLocalPreference(paneOpenPreference);
  const [savedView, setView] = useLocalPreference(paneViewPreference);
  const view: PaneView = settings ? savedView : "assistant";
  const isAssistantOpen = isPaneOpen && view === "assistant";
  const isSettingsOpen = isPaneOpen && view === "settings";
  const [slidesView, setSlidesView] = useState(false);
  const detailsDocks =
    sizes !== undefined &&
    sizes.available - (isPaneOpen ? width : 0) >= sizes.content + sizes.details;
  const [isDetailsPinned, setDetailsPinned] = useLocalPreference(openPreference);
  const [isDetailsFloating, setDetailsFloating] = useState(false);
  const isDetailsOpen = detailsDocks ? isDetailsPinned : isDetailsFloating;
  const setDetailsOpen = detailsDocks ? setDetailsPinned : setDetailsFloating;
  const detailsInsets = detailsDocks && isDetailsOpen;

  const [openedViews, setOpenedViews] = useState<ReadonlySet<PaneView>>(new Set());
  if (isPaneOpen && !openedViews.has(view)) setOpenedViews(new Set([...openedViews, view]));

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

  function show(next: PaneView) {
    setSlidesView(isPaneOpen);
    setView(next);
    setPaneOpen(true);
  }

  function toggleAssistant() {
    if (isAssistantOpen) return setPaneOpen(false);
    flushSync(() => {
      show("assistant");
      setFocusesAssistant(true);
    });
    composer.current?.focus();
  }

  function toggleSettings() {
    if (isSettingsOpen) setPaneOpen(false);
    else show("settings");
  }

  useAssistantHost(toggleAssistant);

  const assistantKey = attachmentKey(attachment.target);
  const paneInset = isPaneOpen ? `var(${paneWidthProperty})` : "0px";
  const style: CSSProperties & Record<`--${string}`, string> = {
    [paneWidthProperty]: `${width}px`,
    "--pane-inset": paneInset,
    "--side-panels-inset": `calc(${paneInset} + ${detailsInsets ? "var(--spacing-side-panel-inset)" : "0px"})`,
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
              icon={assistantIcon}
              shortcut={assistantShortcut}
              aria-controls={paneId}
              aria-expanded={isAssistantOpen}
              onClick={toggleAssistant}
            />
            {settings && (
              <SidePanelToggle
                label={settings.label}
                icon={SlidersHorizontalIcon}
                aria-controls={paneId}
                aria-expanded={isSettingsOpen}
                onClick={toggleSettings}
              />
            )}
          </HeaderActions>
          <aside
            id={detailsId}
            aria-label={label}
            inert={!isDetailsOpen}
            className={`pointer-events-none absolute top-3 right-[calc(var(--pane-inset)+var(--spacing)*3)] z-10 grid w-side-panel gap-2 transition-[right,translate] ${motion} [&_:is(a,button)]:pointer-events-auto ${isDetailsOpen ? "" : "translate-x-side-panel-inset"}`}
          >
            {details}
          </aside>
          <aside
            id={paneId}
            aria-label={view === "settings" && settings ? settings.label : "Assistant"}
            inert={!isPaneOpen}
            className={`absolute inset-y-0 right-0 z-20 flex w-(--pane-width) max-w-full flex-col transition-transform ${motion} ${isPaneOpen ? "" : "translate-x-full"} border-l border-line bg-(--current-surface)`}
          >
            <div className="flex min-h-0 flex-1 overflow-x-clip">
              <div
                className={`flex min-h-0 flex-1 ${slidesView ? `transition-transform ${motion}` : ""} ${view === "settings" ? "-translate-x-full" : ""}`}
              >
                <div inert={view !== "assistant"} className="flex w-full shrink-0 flex-col">
                  {openedViews.has("assistant") && (
                    <CatchBoundary
                      getResetKey={() => assistantKey}
                      errorComponent={({ error, reset }) => (
                        <LoadError
                          label="Couldn’t open the assistant"
                          error={error}
                          onRetry={reset}
                        />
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
                </div>
                {settings && (
                  <div inert={view !== "settings"} className="flex w-full shrink-0 flex-col">
                    {openedViews.has("settings") && settings.content}
                  </div>
                )}
              </div>
            </div>
            <ResizeHandle
              label="Resize the side pane"
              edge="left"
              target={page}
              property={paneWidthProperty}
              value={width}
              min={paneWidth.min}
              max={paneWidth.max}
              defaultValue={paneWidth.default}
              onChange={setWidth}
            />
          </aside>
        </>
      )}
    </div>
  );
}

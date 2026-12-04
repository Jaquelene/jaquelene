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
import { useAgentHost } from "#renderer/agent/agent-host.ts";
import { AgentPanel } from "#renderer/agent/agent-panel.tsx";
import { type Attachment, attachmentKey } from "#renderer/agent/attachment.ts";
import { agentShortcut } from "#renderer/agent/use-agent-shortcut.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { LoadError } from "#renderer/app-shell/load-error.tsx";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { createPreference, useLocalPreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

const agentWidth = { min: 320, max: 640, default: 384 };
const agentWidthProperty = "--agent-pane-width";
const agentOpenPreference = createPreference("agent.pane", Schema.Boolean, false);
const agentWidthPreference = createPreference("agent.paneWidth", Schema.Number, agentWidth.default);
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
  const agentId = useId();
  const page = useRef<HTMLDivElement>(null);
  const contentSpace = useRef<HTMLDivElement>(null);
  const detailsSpace = useRef<HTMLDivElement>(null);
  const composer = useRef<Composer.Handle>(null);
  const [sizes, setSizes] = useState<Sizes>();
  const [width, setWidth] = useLocalPreference(agentWidthPreference);
  const [focusesAgent, setFocusesAgent] = useState(false);

  const [isAgentOpen, setAgentOpen] = useLocalPreference(agentOpenPreference);
  const detailsDocks =
    sizes !== undefined &&
    sizes.available - (isAgentOpen ? width : 0) >= sizes.content + sizes.details;
  const [isDetailsPinned, setDetailsPinned] = useLocalPreference(openPreference);
  const [isDetailsFloating, setDetailsFloating] = useState(false);
  const isDetailsOpen = detailsDocks ? isDetailsPinned : isDetailsFloating;
  const setDetailsOpen = detailsDocks ? setDetailsPinned : setDetailsFloating;
  const detailsInsets = detailsDocks && isDetailsOpen;

  const [hasOpenedAgent, setHasOpenedAgent] = useState(isAgentOpen);
  if (isAgentOpen && !hasOpenedAgent) setHasOpenedAgent(true);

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

  function toggleAgent() {
    if (isAgentOpen) return setAgentOpen(false);
    flushSync(() => {
      setAgentOpen(true);
      setFocusesAgent(true);
    });
    composer.current?.focus();
  }

  useAgentHost(toggleAgent);

  const agentKey = attachmentKey(attachment.target);
  const agentInset = isAgentOpen ? `var(${agentWidthProperty})` : "0px";
  const style: CSSProperties & Record<`--${string}`, string> = {
    [agentWidthProperty]: `${width}px`,
    "--agent-inset": agentInset,
    "--side-panels-inset": `calc(${agentInset} + ${detailsInsets ? "var(--spacing-side-panel-inset)" : "0px"})`,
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
              label="Agent"
              icon={Navigation03Icon}
              shortcut={agentShortcut}
              aria-controls={agentId}
              aria-expanded={isAgentOpen}
              onClick={toggleAgent}
            />
          </HeaderActions>
          <aside
            id={detailsId}
            aria-label={label}
            inert={!isDetailsOpen}
            className={`pointer-events-none absolute top-3 right-[calc(var(--agent-inset)+var(--spacing)*3)] z-10 grid w-side-panel gap-2 transition-[right,translate] ${motion} [&_button]:pointer-events-auto ${isDetailsOpen ? "" : "translate-x-side-panel-inset"}`}
          >
            {details}
          </aside>
          <aside
            id={agentId}
            aria-label="Agent"
            inert={!isAgentOpen}
            className={`absolute inset-y-0 right-0 z-20 flex w-(--agent-pane-width) max-w-full flex-col transition-transform ${motion} ${isAgentOpen ? "" : "translate-x-full"} border-l border-line bg-(--current-surface)`}
          >
            {hasOpenedAgent && (
              <CatchBoundary
                getResetKey={() => agentKey}
                errorComponent={({ error, reset }) => (
                  <LoadError label="Couldn’t open the agent" error={error} onRetry={reset} />
                )}
              >
                <AgentPanel
                  key={agentKey}
                  composer={composer}
                  attachment={attachment}
                  autoFocus={focusesAgent}
                />
              </CatchBoundary>
            )}
            <ResizeHandle
              label="Resize agent"
              edge="left"
              target={page}
              property={agentWidthProperty}
              value={width}
              min={agentWidth.min}
              max={agentWidth.max}
              defaultValue={agentWidth.default}
              onChange={setWidth}
            />
          </aside>
        </>
      )}
    </div>
  );
}

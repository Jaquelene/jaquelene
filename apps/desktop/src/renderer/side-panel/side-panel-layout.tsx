import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { ResizeHandle } from "@jaquelene/ui/resize-handle";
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
import { useAgentHost } from "#renderer/agent/agent-panel-state.ts";
import { AgentPanel } from "#renderer/agent/agent-panel.tsx";
import { contextKey, type SharedContext } from "#renderer/agent/shared-context.ts";
import { agentShortcut } from "#renderer/agent/use-agent-shortcut.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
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

function usePanel(preference: Store<boolean>, docks: boolean) {
  const [isPinned, setPinned] = useLocalPreference(preference);
  const [isFloating, setFloating] = useState(false);

  return {
    isOpen: docks ? isPinned : isFloating,
    setOpen: (open: boolean) => (docks ? setPinned(open) : setFloating(open)),
  };
}

interface Props {
  label: string;
  openPreference: Store<boolean>;
  contentWidth: string;
  details: ReactNode;
  shared: SharedContext;
  children: (inset: string) => ReactNode;
}

export function SidePanelLayout({
  label,
  openPreference,
  contentWidth,
  details,
  shared,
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

  const agentDocks = sizes !== undefined && sizes.available >= sizes.content + width;
  const agent = usePanel(agentOpenPreference, agentDocks);
  const agentInsets = agentDocks && agent.isOpen;
  const detailsDocks =
    sizes !== undefined &&
    sizes.available - (agentInsets ? width : 0) >= sizes.content + sizes.details;
  const detailsPanel = usePanel(openPreference, detailsDocks);
  const detailsInsets = detailsDocks && detailsPanel.isOpen;

  const [hasOpenedAgent, setHasOpenedAgent] = useState(agent.isOpen);
  if (agent.isOpen && !hasOpenedAgent) setHasOpenedAgent(true);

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
    if (agent.isOpen) return agent.setOpen(false);
    flushSync(() => {
      agent.setOpen(true);
      setFocusesAgent(true);
    });
    composer.current?.focus();
  }

  useAgentHost(toggleAgent);

  const agentInset = agentInsets ? `var(${agentWidthProperty})` : "0px";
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
              aria-expanded={detailsPanel.isOpen}
              onClick={() => detailsPanel.setOpen(!detailsPanel.isOpen)}
            />
            <SidePanelToggle
              label="Agent"
              icon={Navigation03Icon}
              shortcut={agentShortcut}
              aria-controls={agentId}
              aria-expanded={agent.isOpen}
              onClick={toggleAgent}
            />
          </HeaderActions>
          <aside
            id={detailsId}
            aria-label={label}
            inert={!detailsPanel.isOpen}
            className={`pointer-events-none absolute top-3 right-[calc(var(--agent-inset)+var(--spacing)*3)] z-10 grid w-side-panel gap-2 transition-[right,translate] ${motion} [&_button]:pointer-events-auto ${detailsPanel.isOpen ? "" : "translate-x-side-panel-inset"}`}
          >
            {details}
          </aside>
          <aside
            id={agentId}
            aria-label="Agent"
            inert={!agent.isOpen}
            className={`absolute inset-y-0 right-0 z-20 flex w-(--agent-pane-width) max-w-full flex-col transition-transform ${motion} ${agent.isOpen ? "" : "translate-x-full"} ${agentDocks ? "border-l border-line bg-(--current-surface)" : "surface-overlay"}`}
          >
            {hasOpenedAgent && (
              <AgentPanel
                key={contextKey(shared.context)}
                composer={composer}
                shared={shared}
                autoFocus={focusesAgent}
              />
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

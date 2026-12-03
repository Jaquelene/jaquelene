import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { Schema } from "effect";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useAgentHost } from "#renderer/agent/agent-panel-state.ts";
import { AgentPanel } from "#renderer/agent/agent-panel.tsx";
import type { SharedContext } from "#renderer/agent/shared-context.ts";
import { agentShortcut } from "#renderer/agent/use-agent-shortcut.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

const View = Schema.Literals(["details", "agent"]);
type View = typeof View.Type;

const viewPreference = createPreference("sidePanel.view", View, "details");
const insets: Record<View, string> = {
  details: "pr-side-panel-inset",
  agent: "pr-agent-panel-inset",
};

interface Props {
  label: string;
  openPreference: Store<boolean>;
  contentWidth: string;
  details: ReactNode;
  shared: SharedContext | undefined;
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
  const id = useId();
  const page = useRef<HTMLDivElement>(null);
  const detailsSpace = useRef<HTMLDivElement>(null);
  const agentSpace = useRef<HTMLDivElement>(null);
  const composer = useRef<Composer.Handle>(null);
  const [fits, setFits] = useState<Record<View, boolean>>();
  const [view, setView] = usePreference(viewPreference);
  const [isPinned, setPinned] = usePreference(openPreference);
  const [isFloating, setFloating] = useState(false);
  const [focusesAgent, setFocusesAgent] = useState(false);
  const isDocked = fits?.[view] ?? false;
  const isOpen = isDocked ? isPinned : isFloating;

  useLayoutEffect(() => {
    const { current: available } = page;
    const { current: forDetails } = detailsSpace;
    const { current: forAgent } = agentSpace;
    if (!available || !forDetails || !forAgent) return;

    const measure = () =>
      setFits({
        details: forDetails.offsetWidth <= available.offsetWidth,
        agent: forAgent.offsetWidth <= available.offsetWidth,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(available);
    observer.observe(forDetails);
    observer.observe(forAgent);
    measure();
    return () => observer.disconnect();
  }, []);

  function close() {
    if (isDocked) setPinned(false);
    else setFloating(false);
  }

  function show(next: View) {
    flushSync(() => {
      setView(next);
      if (fits?.[next]) setPinned(true);
      else setFloating(true);
      if (next === "agent") setFocusesAgent(true);
    });
    if (next === "agent") composer.current?.focus();
  }

  function toggle(next: View) {
    if (isOpen && view === next) close();
    else show(next);
  }

  useAgentHost({ showAgent: () => show("agent"), toggleAgent: () => toggle("agent") });

  const surface = view === "agent" ? (isDocked ? "surface-raised" : "surface-overlay") : "";
  const layout =
    view === "agent"
      ? "bottom-3 flex w-agent-panel max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl"
      : "pointer-events-none grid w-side-panel gap-2 [&_button]:pointer-events-auto";

  return (
    <div ref={page} className="relative h-full overflow-hidden">
      <div ref={detailsSpace} className="invisible absolute w-max pr-side-panel-inset">
        <div className={contentWidth} />
      </div>
      <div ref={agentSpace} className="invisible absolute w-max pr-agent-panel-inset">
        <div className={contentWidth} />
      </div>
      {fits && (
        <>
          {children(
            `transition-[padding] duration-200 ease-out ${isDocked && isOpen ? insets[view] : ""}`,
          )}
          <HeaderActions>
            <SidePanelToggle
              label={label}
              icon={PanelRightIcon}
              aria-controls={id}
              aria-expanded={isOpen && view === "details"}
              onClick={() => toggle("details")}
            />
            <SidePanelToggle
              label="Agent"
              icon={Navigation03Icon}
              shortcut={agentShortcut}
              aria-controls={id}
              aria-expanded={isOpen && view === "agent"}
              onClick={() => toggle("agent")}
            />
          </HeaderActions>
          <aside
            id={id}
            aria-label={view === "agent" ? "Agent" : label}
            inert={!isOpen}
            className={`absolute top-3 right-3 z-10 transition-transform duration-200 ease-out ${isOpen ? "" : "translate-x-[calc(100%+0.75rem)]"} ${layout} ${surface}`}
          >
            {view === "agent" ? (
              <AgentPanel composer={composer} shared={shared} autoFocus={focusesAgent} />
            ) : (
              details
            )}
          </aside>
        </>
      )}
    </div>
  );
}

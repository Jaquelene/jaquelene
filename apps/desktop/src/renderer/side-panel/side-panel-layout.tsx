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
import { createPreference, useLocalPreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

const View = Schema.Literals(["details", "agent"]);
type View = typeof View.Type;

const viewPreference = createPreference("sidePanel.view", View, "details");
const views = {
  details: {
    inset: "pr-side-panel-inset",
    hidden: "translate-x-side-panel-inset",
    layout: "pointer-events-none grid w-side-panel gap-2 [&_button]:pointer-events-auto",
  },
  agent: {
    inset: "pr-agent-panel-inset",
    hidden: "translate-x-agent-panel-inset",
    layout:
      "bottom-3 flex w-agent-panel max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl",
  },
} satisfies Record<View, Record<string, string>>;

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
  const spaces = useRef<Partial<Record<View, HTMLDivElement | null>>>({});
  const composer = useRef<Composer.Handle>(null);
  const [fits, setFits] = useState<Record<View, boolean>>();
  const [view, setView] = useLocalPreference(viewPreference);
  const [isPinned, setPinned] = useLocalPreference(openPreference);
  const [isFloating, setFloating] = useState(false);
  const [focusesAgent, setFocusesAgent] = useState(false);
  const isDocked = fits?.[view] ?? false;
  const isOpen = isDocked ? isPinned : isFloating;
  const isAgent = view === "agent";

  useLayoutEffect(() => {
    const { current: available } = page;
    const { details: forDetails, agent: forAgent } = spaces.current;
    if (!available || !forDetails || !forAgent) return;

    const measure = () =>
      setFits({
        details: forDetails.offsetWidth <= available.offsetWidth,
        agent: forAgent.offsetWidth <= available.offsetWidth,
      });
    const observer = new ResizeObserver(measure);
    for (const element of [available, forDetails, forAgent]) observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  function show(next: View) {
    const docks = fits?.[next] ?? false;
    flushSync(() => {
      setView(next);
      setFloating(!docks);
      if (docks) setPinned(true);
      if (next === "agent") setFocusesAgent(true);
    });
    if (next === "agent") composer.current?.focus();
  }

  function toggle(next: View) {
    if (!isOpen || view !== next) show(next);
    else if (isDocked) setPinned(false);
    else setFloating(false);
  }

  useAgentHost({ showAgent: () => show("agent"), toggleAgent: () => toggle("agent") });

  return (
    <div ref={page} className="relative h-full overflow-hidden">
      {(["details", "agent"] as const).map((space) => (
        <div
          key={space}
          ref={(element) => {
            spaces.current[space] = element;
          }}
          className={`invisible absolute w-max ${views[space].inset}`}
        >
          <div className={contentWidth} />
        </div>
      ))}
      {fits && (
        <>
          {children(
            `transition-[padding] duration-200 ease-out ${isDocked && isOpen ? views[view].inset : ""}`,
          )}
          <HeaderActions>
            <SidePanelToggle
              label={label}
              icon={PanelRightIcon}
              aria-controls={id}
              aria-expanded={isOpen && !isAgent}
              onClick={() => toggle("details")}
            />
            <SidePanelToggle
              label="Agent"
              icon={Navigation03Icon}
              shortcut={agentShortcut}
              aria-controls={id}
              aria-expanded={isOpen && isAgent}
              onClick={() => toggle("agent")}
            />
          </HeaderActions>
          <aside
            id={id}
            aria-label={isAgent ? "Agent" : label}
            inert={!isOpen}
            className={`absolute top-3 right-3 z-10 transition-transform duration-200 ease-out ${isOpen ? "" : views[view].hidden} ${views[view].layout} ${isAgent ? (isDocked ? "surface-raised" : "surface-overlay") : ""}`}
          >
            {isAgent ? (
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

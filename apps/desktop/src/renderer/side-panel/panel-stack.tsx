import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { SmoothHeight } from "@jaquelene/ui/smooth-height";
import { Schema } from "effect";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export interface PanelPage {
  id: string;
  label: string;
  summary: ReactNode;
  title: string;
  content: ReactNode;
}

export interface PanelSection {
  id: string;
  title: string;
  pages: readonly PanelPage[];
}

const card = "surface-raised rounded-xl p-1.5";

const collapsedSections = createPreference(
  "sidePanel.collapsedSections",
  Schema.Array(Schema.String),
  [],
);

function SectionCard({ section: { id: sectionId, title, pages } }: { section: PanelSection }) {
  const [collapsed, setCollapsed] = usePreference(collapsedSections);
  const [isShowingPage, setShowingPage] = useState(false);
  const [shownId, setShownId] = useState<string>();
  const opener = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const shown = pages.find(({ id }) => id === shownId);

  const showPage = (id: string, button: HTMLButtonElement) => {
    opener.current = button;
    flushSync(() => {
      setShownId(id);
      setShowingPage(true);
    });
    backButton.current?.focus();
  };

  const showList = () => {
    flushSync(() => setShowingPage(false));
    opener.current?.focus();
  };

  return (
    <SmoothHeight
      trigger={isShowingPage}
      className="overflow-x-clip"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isShowingPage) return;
        event.stopPropagation();
        showList();
      }}
    >
      <div
        className={`grid w-[200%] grid-cols-2 items-start transition-transform duration-200 ease-out motion-reduce:transition-none ${isShowingPage ? "-translate-x-1/2" : ""}`}
      >
        <Collapsible.Root
          inert={isShowingPage}
          open={!collapsed.includes(sectionId)}
          onOpenChange={(isExpanded) =>
            setCollapsed(
              isExpanded ? collapsed.filter((id) => id !== sectionId) : [...collapsed, sectionId],
            )
          }
          className={`${card} ${isShowingPage ? "h-0" : ""}`}
        >
          <h2>
            <Collapsible.Summary className="font-medium">
              {title}
              <Collapsible.Indicator>
                <HugeiconsIcon icon={ArrowRight01Icon} />
              </Collapsible.Indicator>
            </Collapsible.Summary>
          </h2>
          <Collapsible.Panel>
            <ul className="grid">
              {pages.map(({ id, label, summary }) => (
                <li key={id}>
                  <Button
                    variant="ghost"
                    className="w-full justify-between"
                    onClick={(event) => showPage(id, event.currentTarget)}
                  >
                    <span className="truncate">{label}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-muted tabular-nums">
                      {summary}
                      <HugeiconsIcon icon={ArrowRight01Icon} />
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          </Collapsible.Panel>
        </Collapsible.Root>
        <section inert={!isShowingPage} className={`${card} ${isShowingPage ? "" : "h-0"}`}>
          {shown && (
            <>
              <h2>
                <Button ref={backButton} variant="ghost" className="px-1.5" onClick={showList}>
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="text-muted" />
                  {shown.title}
                </Button>
              </h2>
              <div className="grid gap-2 px-2.5 pt-1.5 pb-2">{shown.content}</div>
            </>
          )}
        </section>
      </div>
    </SmoothHeight>
  );
}

export function PanelStack({ sections }: { sections: readonly PanelSection[] }) {
  return (
    <div className="grid gap-3">
      {sections.map((section) => (
        <SectionCard key={section.id} section={section} />
      ))}
    </div>
  );
}

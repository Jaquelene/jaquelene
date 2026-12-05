import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { SmoothHeight } from "@jaquelene/ui/smooth-height";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";

interface PanelRowBase {
  id: string;
  label: string;
  summary: ReactNode;
}

export interface PanelPage extends PanelRowBase {
  title: string;
  content: ReactNode;
}

export interface PanelAction extends PanelRowBase {
  onSelect: () => void;
}

export interface PanelSection {
  id: string;
  title?: string;
  rows: readonly (PanelPage | PanelAction)[];
}

function isPage(row: PanelPage | PanelAction): row is PanelPage {
  return "content" in row;
}

const card = "surface-raised rounded-xl p-1.5";

interface SectionProps {
  section: PanelSection;
  onOpen: (id: string, button: HTMLButtonElement) => void;
}

function SectionCard({ section: { title, rows: items }, onOpen }: SectionProps) {
  const rows = (
    <ul className="grid">
      {items.map((row) => (
        <li key={row.id}>
          <Button
            variant="ghost"
            className="w-full justify-between"
            onClick={(event) =>
              isPage(row) ? onOpen(row.id, event.currentTarget) : row.onSelect()
            }
          >
            <span className="truncate">{row.label}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-muted tabular-nums">
              {row.summary}
              <HugeiconsIcon icon={ArrowRight01Icon} />
            </span>
          </Button>
        </li>
      ))}
    </ul>
  );

  if (!title) return <div className={card}>{rows}</div>;

  return (
    <Collapsible.Root defaultOpen className={card}>
      <h2>
        <Collapsible.Summary className="font-medium">
          {title}
          <Collapsible.Indicator>
            <HugeiconsIcon icon={ArrowRight01Icon} />
          </Collapsible.Indicator>
        </Collapsible.Summary>
      </h2>
      <Collapsible.Panel>{rows}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function PanelStack({ sections }: { sections: readonly PanelSection[] }) {
  const [isOpen, setOpen] = useState(false);
  const [shownId, setShownId] = useState<string>();
  const opener = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const shown = sections
    .flatMap(({ rows }) => rows)
    .filter(isPage)
    .find(({ id }) => id === shownId);

  const open = (id: string, button: HTMLButtonElement) => {
    opener.current = button;
    flushSync(() => {
      setShownId(id);
      setOpen(true);
    });
    backButton.current?.focus();
  };

  const close = () => {
    flushSync(() => setOpen(false));
    opener.current?.focus();
  };

  return (
    <SmoothHeight
      trigger={isOpen}
      className="overflow-x-clip"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.stopPropagation();
        close();
      }}
    >
      <div
        className={`grid w-[200%] grid-cols-2 items-start transition-transform duration-200 ease-out motion-reduce:transition-none ${isOpen ? "-translate-x-1/2" : ""}`}
      >
        <div inert={isOpen} className={`grid gap-3 ${isOpen ? "h-0" : ""}`}>
          {sections.map((section) => (
            <SectionCard key={section.id} section={section} onOpen={open} />
          ))}
        </div>
        <section inert={!isOpen} className={`${card} ${isOpen ? "" : "h-0"}`}>
          {shown && (
            <>
              <h2>
                <Button ref={backButton} variant="ghost" className="px-1.5" onClick={close}>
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

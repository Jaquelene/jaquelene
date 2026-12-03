import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { SmoothHeight } from "@jaquelene/ui/smooth-height";
import { Fragment, type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";

export interface PanelPage {
  id: string;
  label: string;
  summary: ReactNode;
  title: string;
  content: ReactNode;
  separated?: boolean;
}

export function PanelStack({ pages }: { pages: readonly PanelPage[] }) {
  const [isOpen, setOpen] = useState(false);
  const [shownId, setShownId] = useState<string>();
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const backButton = useRef<HTMLButtonElement>(null);
  const shown = pages.find(({ id }) => id === shownId);

  const open = (id: string) => {
    flushSync(() => {
      setShownId(id);
      setOpen(true);
    });
    backButton.current?.focus();
  };

  const close = () => {
    flushSync(() => setOpen(false));
    if (shownId) rows.current.get(shownId)?.focus();
  };

  return (
    <SmoothHeight
      trigger={isOpen}
      className="surface-raised overflow-clip rounded-xl"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isOpen) return;
        event.stopPropagation();
        close();
      }}
    >
      <div
        className={`grid w-[200%] grid-cols-2 items-start transition-transform duration-200 ease-out motion-reduce:transition-none ${isOpen ? "-translate-x-1/2" : ""}`}
      >
        <ul inert={isOpen} className={`grid p-1.5 ${isOpen ? "h-0" : ""}`}>
          {pages.map(({ id, label, summary, separated }) => (
            <Fragment key={id}>
              {separated && <li role="separator" className="mx-2.5 my-1 h-px bg-line" />}
              <li>
                <Button
                  ref={(button) => {
                    if (button) rows.current.set(id, button);
                    else rows.current.delete(id);
                  }}
                  variant="ghost"
                  className="w-full justify-between"
                  onClick={() => open(id)}
                >
                  <span className="truncate">{label}</span>
                  <span className="flex shrink-0 items-center gap-1.5 text-muted tabular-nums">
                    {summary}
                    <HugeiconsIcon icon={ArrowRight01Icon} />
                  </span>
                </Button>
              </li>
            </Fragment>
          ))}
        </ul>
        <section inert={!isOpen} className={`p-1.5 ${isOpen ? "" : "h-0"}`}>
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

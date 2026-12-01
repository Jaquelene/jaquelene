import { Shell } from "@jaquelene/ui/shell";
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { usePreference } from "#renderer/preferences/preference.ts";
import { SidePanelPopover } from "#renderer/side-panel/side-panel-popover.tsx";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import type { Store } from "#renderer/store.ts";

interface Props {
  label: string;
  openPreference: Store<boolean>;
  contentWidth: string;
  details: ReactNode;
  children: (inset: string) => ReactNode;
}

export function SidePanelLayout({ label, openPreference, contentWidth, details, children }: Props) {
  const id = useId();
  const page = useRef<HTMLDivElement>(null);
  const requiredSpace = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState<boolean>();
  const [isOpen, setOpen] = usePreference(openPreference);

  useLayoutEffect(() => {
    const { current: available } = page;
    const { current: required } = requiredSpace;
    if (!available || !required) return;

    const measure = () => setFits(required.offsetWidth <= available.offsetWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(available);
    observer.observe(required);
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={page} className="relative h-full overflow-hidden">
      <div ref={requiredSpace} className="invisible absolute w-max pr-side-panel-inset">
        <div className={contentWidth} />
      </div>
      {fits !== undefined && (
        <>
          {children(
            `transition-[padding] duration-200 ease-out ${fits && isOpen ? "pr-side-panel-inset" : ""}`,
          )}
          <Shell.PanelHeaderActions>
            {fits ? (
              <SidePanelToggle
                label={label}
                aria-controls={id}
                aria-expanded={isOpen}
                onClick={() => setOpen(!isOpen)}
              />
            ) : (
              <SidePanelPopover label={label}>{details}</SidePanelPopover>
            )}
          </Shell.PanelHeaderActions>
          {fits && (
            <aside
              id={id}
              aria-label={label}
              inert={!isOpen}
              className={`pointer-events-none absolute top-3 right-3 grid w-side-panel gap-2 transition-transform duration-200 ease-out ${isOpen ? "" : "translate-x-side-panel-inset"} [&_button]:pointer-events-auto`}
            >
              {details}
            </aside>
          )}
        </>
      )}
    </div>
  );
}

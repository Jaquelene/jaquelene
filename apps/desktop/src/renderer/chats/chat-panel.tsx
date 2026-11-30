import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Shell } from "@jaquelene/ui/shell";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Schema } from "effect";
import { type ComponentProps, type ReactNode, useId, useSyncExternalStore } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

const label = "Chat details";
const openPreference = createPreference("chat.panel", Schema.Boolean, false);
const wideWindow = window.matchMedia("(width >= 75rem)");

function subscribeToWidth(listener: () => void) {
  wideWindow.addEventListener("change", listener);
  return () => wideWindow.removeEventListener("change", listener);
}

export function ChatPanel({ children }: { children: ReactNode }) {
  const id = useId();
  const [isOpen, setOpen] = usePreference(openPreference);
  const isWide = useSyncExternalStore(subscribeToWidth, () => wideWindow.matches);

  if (!isWide) {
    return (
      <Popover.Root>
        <Shell.PanelHeaderActions>
          <Popover.Trigger render={<Toggle />} />
        </Shell.PanelHeaderActions>
        <Popover.Cards align="end" sideOffset={16} aria-label={label} className="w-62">
          {children}
        </Popover.Cards>
      </Popover.Root>
    );
  }

  return (
    <>
      <Shell.PanelHeaderActions>
        <Toggle aria-controls={id} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} />
      </Shell.PanelHeaderActions>
      <aside
        id={id}
        aria-label={label}
        inert={!isOpen}
        className={`flex w-64 shrink-0 flex-col transition-[margin] duration-200 ease-out ${isOpen ? "" : "-mr-64"}`}
      >
        <ScrollArea contentClassName="grid gap-2 py-2 pr-2">{children}</ScrollArea>
      </aside>
    </>
  );
}

function Toggle(props: Omit<ComponentProps<typeof TooltipButton>, "label" | "children">) {
  return (
    <TooltipButton
      {...props}
      label={label}
      side="bottom"
      className="aria-expanded:bg-fill aria-expanded:text-foreground"
    >
      <HugeiconsIcon icon={PanelRightIcon} />
    </TooltipButton>
  );
}

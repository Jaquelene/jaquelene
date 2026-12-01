import { Popover } from "@jaquelene/ui/popover";
import type { ReactNode } from "react";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";

interface Props {
  label: string;
  children: ReactNode;
}

export function SidePanelPopover({ label, children }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger render={<SidePanelToggle label={label} />} />
      <Popover.Cards align="end" sideOffset={16} aria-label={label} className="w-side-panel">
        {children}
      </Popover.Cards>
    </Popover.Root>
  );
}

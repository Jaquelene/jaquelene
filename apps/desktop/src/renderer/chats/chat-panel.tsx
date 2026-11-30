import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { Shell } from "@jaquelene/ui/shell";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ComponentProps, type ReactNode, useId } from "react";

const label = "Chat details";

interface Props {
  fits: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}

export function ChatPanel({ fits, isOpen, onOpenChange, children }: Props) {
  const id = useId();

  if (!fits) {
    return (
      <Popover.Root>
        <Shell.PanelHeaderActions>
          <Popover.Trigger render={<Toggle />} />
        </Shell.PanelHeaderActions>
        <Popover.Cards align="end" sideOffset={16} aria-label={label} className="w-chat-panel">
          {children}
        </Popover.Cards>
      </Popover.Root>
    );
  }

  return (
    <>
      <Shell.PanelHeaderActions>
        <Toggle aria-controls={id} aria-expanded={isOpen} onClick={() => onOpenChange(!isOpen)} />
      </Shell.PanelHeaderActions>
      <aside
        id={id}
        aria-label={label}
        inert={!isOpen}
        className={`pointer-events-none absolute top-3 right-3 grid w-chat-panel gap-2 transition-transform duration-200 ease-out ${isOpen ? "" : "translate-x-chat-inset"} [&_button]:pointer-events-auto`}
      >
        {children}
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

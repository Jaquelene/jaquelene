import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ComponentProps } from "react";

interface Props extends Omit<ComponentProps<typeof TooltipButton>, "children"> {
  icon: IconSvgElement;
}

export function SidePanelToggle({ icon, ...props }: Props) {
  return (
    <TooltipButton
      {...props}
      side="bottom"
      className="aria-expanded:bg-fill aria-expanded:text-foreground"
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

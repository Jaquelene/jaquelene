import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ComponentProps } from "react";

export function SidePanelToggle(props: Omit<ComponentProps<typeof TooltipButton>, "children">) {
  return (
    <TooltipButton
      {...props}
      side="bottom"
      className="aria-expanded:bg-fill aria-expanded:text-foreground"
    >
      <HugeiconsIcon icon={PanelRightIcon} />
    </TooltipButton>
  );
}

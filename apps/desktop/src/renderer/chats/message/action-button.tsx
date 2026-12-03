import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ComponentProps } from "react";

interface Props extends Omit<ComponentProps<typeof TooltipButton>, "children"> {
  icon: IconSvgElement;
}

export function ActionButton({ icon, ...props }: Props) {
  return (
    <TooltipButton {...props} side="bottom" className="size-6 [&_svg]:size-3.5">
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

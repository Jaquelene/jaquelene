import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { Ref } from "react";

interface Props {
  label: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export function CreateButton({ label, onClick, ref }: Props) {
  return (
    <TooltipButton ref={ref} label={label} side="bottom" onClick={onClick}>
      <HugeiconsIcon icon={Add01Icon} />
    </TooltipButton>
  );
}

import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";

export function SelectionTick({ isSelected }: { isSelected: boolean }) {
  return (
    <span className="size-3.5 shrink-0">
      {isSelected && <HugeiconsIcon icon={Tick02Icon} className="size-3.5" />}
    </span>
  );
}

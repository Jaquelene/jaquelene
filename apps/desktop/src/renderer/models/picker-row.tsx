import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ReactNode } from "react";

interface Props {
  isSelected: boolean;
  onSelect: () => void;
  trailing?: ReactNode;
  children: ReactNode;
}

export function PickerRow({ isSelected, onSelect, trailing, children }: Props) {
  return (
    <div className="group/row flex h-8 items-center rounded-lg text-muted [contain-intrinsic-size:auto_2rem] [content-visibility:auto] hover:bg-hover hover:text-foreground has-[>[aria-pressed=true]]:text-foreground">
      <button
        type="button"
        data-picker-row
        aria-pressed={isSelected}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left -outline-offset-2"
        onClick={onSelect}
      >
        <HugeiconsIcon
          icon={Tick02Icon}
          className={isSelected ? "size-3.5 shrink-0" : "invisible size-3.5 shrink-0"}
        />
        {children}
      </button>
      {trailing && <div className="flex shrink-0 items-center gap-2 pr-2">{trailing}</div>}
    </div>
  );
}

import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import DragDropVerticalIcon from "@hugeicons-pro/core-stroke-rounded/DragDropVerticalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dock } from "@jaquelene/ui/dock";
import { FloatingBar } from "@jaquelene/ui/floating-bar";
import { escapeShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Schema } from "effect";
import type { ReactNode } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const selectionBarPosition = createPreference(
  "selectionBar.position",
  Schema.NullOr(Schema.Struct({ x: Schema.Number, y: Schema.Number })),
  null,
);

interface Props {
  count: number;
  onClear: () => void;
  children: ReactNode;
}

export function SelectionBar({ count, onClear, children }: Props) {
  const [position, setPosition] = usePreference(selectionBarPosition);
  return (
    <Dock.Root position={position} onPositionChange={setPosition}>
      <FloatingBar.Root role="toolbar" aria-label="Selection">
        <Dock.Handle className="size-7 rounded-lg text-muted interactive">
          <HugeiconsIcon icon={DragDropVerticalIcon} className="size-4" />
        </Dock.Handle>
        <span className="pr-2 text-muted tabular-nums">{formatCount(count)} selected</span>
        <FloatingBar.Separator />
        {children}
        <FloatingBar.Separator />
        <TooltipButton label="Clear selection" shortcut={escapeShortcut} onClick={onClear}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </FloatingBar.Root>
    </Dock.Root>
  );
}

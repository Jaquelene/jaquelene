import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import DragDropVerticalIcon from "@hugeicons-pro/core-stroke-rounded/DragDropVerticalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dock } from "@jaquelene/ui/dock";
import { FloatingBar } from "@jaquelene/ui/floating-bar";
import { escapeShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Schema } from "effect";
import type { ItemAction } from "#renderer/items/item-action.tsx";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const selectionBarPosition = createPreference(
  "selectionBar.position",
  Schema.NullOr(Schema.Struct({ x: Schema.Number, y: Schema.Number })),
  null,
);

interface Props<Id extends string> {
  count: number;
  actions: readonly ItemAction<Id>[];
  onAction: (id: Id) => void;
  onClear: () => void;
}

export function SelectionBar<Id extends string>({ count, actions, onAction, onClear }: Props<Id>) {
  const [position, setPosition] = usePreference(selectionBarPosition);
  return (
    <Dock.Root position={position} onPositionChange={setPosition}>
      <FloatingBar.Root role="toolbar" aria-label="Selection">
        <Dock.Handle className="size-7 rounded-lg text-muted interactive">
          <HugeiconsIcon icon={DragDropVerticalIcon} className="size-4" />
        </Dock.Handle>
        <span className="pr-2 text-muted tabular-nums">{formatCount(count)} selected</span>
        <FloatingBar.Separator />
        {actions.map(({ id, label, icon, shortcut }) => (
          <TooltipButton key={id} label={label} shortcut={shortcut} onClick={() => onAction(id)}>
            <HugeiconsIcon icon={icon} />
          </TooltipButton>
        ))}
        <FloatingBar.Separator />
        <TooltipButton label="Clear selection" shortcut={escapeShortcut} onClick={onClear}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </FloatingBar.Root>
    </Dock.Root>
  );
}

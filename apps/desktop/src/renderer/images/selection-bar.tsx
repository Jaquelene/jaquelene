import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import DragDropVerticalIcon from "@hugeicons-pro/core-stroke-rounded/DragDropVerticalIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dock } from "@jaquelene/ui/dock";
import { FloatingBar } from "@jaquelene/ui/floating-bar";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Schema } from "effect";
import type { Asset } from "#bridge/assets.ts";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const deleteShortcut = { key: "Backspace" };
const clearShortcut = { key: "Escape" };

const selectionBarPosition = createPreference(
  "selectionBar.position",
  Schema.NullOr(Schema.Struct({ x: Schema.Number, y: Schema.Number })),
  null,
);

interface Props {
  count: number;
  sole: Asset | undefined;
  onDelete: () => void;
  onClear: () => void;
}

export function SelectionBar({ count, sole, onDelete, onClear }: Props) {
  const [position, setPosition] = usePreference(selectionBarPosition);
  return (
    <Dock.Root position={position} onPositionChange={setPosition}>
      <FloatingBar.Root role="toolbar" aria-label="Selected images">
        <Dock.Handle className="size-7 rounded-lg text-muted interactive">
          <HugeiconsIcon icon={DragDropVerticalIcon} className="size-4" />
        </Dock.Handle>
        <span className="pr-2 text-muted tabular-nums">{formatCount(count)} selected</span>
        <FloatingBar.Separator />
        {sole && (
          <TooltipButton label="Rename" onClick={() => renameImageDialog.openWithPayload(sole)}>
            <HugeiconsIcon icon={PencilEdit02Icon} />
          </TooltipButton>
        )}
        <TooltipButton label="Delete" shortcut={deleteShortcut} onClick={onDelete}>
          <HugeiconsIcon icon={Delete02Icon} />
        </TooltipButton>
        <FloatingBar.Separator />
        <TooltipButton label="Clear selection" shortcut={clearShortcut} onClick={onClear}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </FloatingBar.Root>
    </Dock.Root>
  );
}

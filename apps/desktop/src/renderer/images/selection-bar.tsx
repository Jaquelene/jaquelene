import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { FloatingBar } from "@jaquelene/ui/floating-bar";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { Asset } from "#bridge/assets.ts";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { formatCount } from "#renderer/usage/format-usage.ts";

const deleteShortcut = { key: "Backspace" };
const clearShortcut = { key: "Escape" };

interface Props {
  count: number;
  sole: Asset | undefined;
  onDelete: () => void;
  onClear: () => void;
}

export function SelectionBar({ count, sole, onDelete, onClear }: Props) {
  return (
    <FloatingBar.Root role="toolbar" aria-label="Selected images" className="bottom-full mb-4">
      <span className="px-2 text-muted tabular-nums">{formatCount(count)} selected</span>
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
  );
}

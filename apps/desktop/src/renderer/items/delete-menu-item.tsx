import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import type { FinalFocus } from "#renderer/final-focus.ts";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import { ActionMenuItems, type ItemAction } from "#renderer/items/item-action.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

export const deleteShortcut: Shortcut = { key: "Backspace", command: true };

export function deleteAction(deletePrompt: DeletePrompt, count: number): ItemAction<"delete"> {
  const noun = deletePrompt.getNoun(count);
  return {
    id: "delete",
    label: "Delete",
    menuLabel: count === 1 ? `Delete ${noun}` : `Delete ${formatCount(count)} ${noun}`,
    icon: Delete02Icon,
    shortcut: deleteShortcut,
  };
}

interface Props {
  deletePrompt: DeletePrompt;
  items: readonly ListItem[];
  finalFocus?: FinalFocus;
}

export function DeleteMenuItem({ deletePrompt, items, finalFocus }: Props) {
  return (
    <ActionMenuItems
      actions={[deleteAction(deletePrompt, items.length)]}
      onAction={() => deletePrompt.open(items, finalFocus)}
    />
  );
}

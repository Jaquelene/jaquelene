import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ItemCommand } from "#renderer/items/item-command.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

export function asListItem(item: ListItem) {
  return item;
}

export function deleteCommand<Item>(
  deletePrompt: DeletePrompt,
  toListItem: (item: Item) => ListItem,
): ItemCommand<Item> {
  return {
    id: "delete",
    label: "Delete",
    menuLabel: (count) => {
      const noun = deletePrompt.getNoun(count);
      return count === 1 ? `Delete ${noun}` : `Delete ${formatCount(count)} ${noun}`;
    },
    icon: Delete02Icon,
    shortcut: { key: "Backspace", command: true },
    run: (items, finalFocus) => deletePrompt.open(items.map(toListItem), finalFocus),
  };
}

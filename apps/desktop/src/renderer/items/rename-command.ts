import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { toasts } from "@jaquelene/ui/toast";
import { String } from "effect";
import type { ItemCommand } from "#renderer/items/item-command.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { nameDialog } from "#renderer/name-dialog.tsx";

export function renameCommand<Item>(
  noun: string,
  toListItem: (item: Item) => ListItem,
  rename: (id: string, name: string) => Promise<unknown>,
  stem?: (name: string) => string,
): ItemCommand<Item> {
  return {
    id: "rename",
    label: "Rename",
    menuLabel: () => "Rename…",
    icon: PencilEdit02Icon,
    shortcut: { key: "F2" },
    single: true,
    run: ([item]) => {
      if (!item) return;
      const { id, name } = toListItem(item);
      nameDialog.openWithPayload({
        title: `Rename ${noun}`,
        label: `${String.capitalize(noun)} name`,
        action: "Rename",
        name,
        stem,
        submit: (newName) =>
          rename(id, newName).catch(() => toasts.add({ title: `Couldn’t rename the ${noun}` })),
      });
    },
  };
}

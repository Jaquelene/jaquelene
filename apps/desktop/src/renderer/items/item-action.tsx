import type { IconSvgElement } from "@hugeicons/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";

export interface ItemAction<Id extends string = string> {
  id: Id;
  label: string;
  menuLabel?: string;
  icon: IconSvgElement;
  shortcut?: Shortcut;
}

export function findShortcutAction<Id extends string>(
  event: KeyboardEvent,
  actions: readonly ItemAction<Id>[],
) {
  return actions.find(({ shortcut }) => shortcut && matchesShortcut(event, shortcut));
}

interface MenuItemsProps<Id extends string> {
  actions: readonly ItemAction<Id>[];
  onAction: (id: Id) => void;
}

export function ActionMenuItems<Id extends string>({ actions, onAction }: MenuItemsProps<Id>) {
  return actions.map(({ id, label, menuLabel, icon }) => (
    <Menu.Item key={id} onClick={() => onAction(id)}>
      <HugeiconsIcon icon={icon} />
      {menuLabel ?? label}
    </Menu.Item>
  ));
}

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { isFreeKeyDown } from "#renderer/use-shortcut.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export interface ItemCommand<Item> {
  readonly id: string;
  readonly label: string;
  readonly menuLabel?: (count: number) => string;
  readonly icon: IconSvgElement;
  readonly shortcut?: Shortcut;
  readonly single?: boolean;
  readonly run: (items: readonly Item[], finalFocus?: FinalFocus) => void;
}

export function commandsFor<Item>(commands: readonly ItemCommand<Item>[], count: number) {
  return commands.filter((command) => count > 0 && (!command.single || count === 1));
}

export function findCommand<Item>(
  event: KeyboardEvent,
  commands: readonly ItemCommand<Item>[],
  count: number,
) {
  return commandsFor(commands, count).find(
    ({ shortcut }) => shortcut && matchesShortcut(event, shortcut),
  );
}

interface MenuItemsProps<Item> {
  commands: readonly ItemCommand<Item>[];
  count: number;
  onRun: (command: ItemCommand<Item>) => void;
}

export function CommandMenuItems<Item>({ commands, count, onRun }: MenuItemsProps<Item>) {
  return commandsFor(commands, count).map((command) => (
    <Menu.Item key={command.id} onClick={() => onRun(command)}>
      <HugeiconsIcon icon={command.icon} />
      {command.menuLabel?.(count) ?? command.label}
    </Menu.Item>
  ));
}

export function useCommandShortcuts<Item>(
  commands: readonly ItemCommand<Item>[],
  items: readonly Item[],
) {
  useWindowKeyDown((event) => {
    if (!isFreeKeyDown(event)) return;
    const command = findCommand(event, commands, items.length);
    if (!command) return;
    event.preventDefault();
    command.run(items);
  });
}

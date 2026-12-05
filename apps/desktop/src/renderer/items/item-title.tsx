import type { ReactNode } from "react";
import {
  CommandMenuItems,
  type ItemCommand,
  useCommandShortcuts,
} from "#renderer/items/item-command.tsx";
import { OptionsMenu } from "#renderer/options-menu.tsx";

interface Props<Item> {
  item: Item;
  name: string;
  commands: readonly ItemCommand<Item>[];
  children?: ReactNode;
}

export function ItemTitle<Item>({ item, name, commands, children }: Props<Item>) {
  const items = [item];
  useCommandShortcuts(commands, items);

  return (
    <span className="flex items-center gap-1">
      {children ?? <span className="truncate">{name}</span>}
      <OptionsMenu label={`Options for ${name}`}>
        <CommandMenuItems
          commands={commands}
          count={items.length}
          onRun={(command) => command.run(items)}
        />
      </OptionsMenu>
    </span>
  );
}

import { ContextMenu } from "@jaquelene/ui/context-menu";
import type { ReactElement, ReactNode } from "react";
import { CommandMenuItems, type ItemCommand } from "#renderer/items/item-command.tsx";

interface Props<Item> {
  item: Item;
  commands: readonly ItemCommand<Item>[];
  render: ReactElement;
  children: ReactNode;
}

export function ItemContextMenu<Item>({ item, commands, render, children }: Props<Item>) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={render}>{children}</ContextMenu.Trigger>
      <ContextMenu.Content>
        <CommandMenuItems commands={commands} count={1} onRun={(command) => command.run([item])} />
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}

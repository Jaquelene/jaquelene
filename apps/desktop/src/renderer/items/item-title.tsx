import type { ReactNode } from "react";
import { DeleteMenuItem } from "#renderer/items/delete-menu-item.tsx";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";

interface Props extends ListItem {
  deletePrompt: DeletePrompt;
  children?: ReactNode;
}

export function ItemTitle({ id, name, deletePrompt, children }: Props) {
  return (
    <span className="flex items-center gap-1">
      <span className="truncate">{name}</span>
      <OptionsMenu label={`Options for ${name}`}>
        {children}
        <DeleteMenuItem deletePrompt={deletePrompt} items={[{ id, name }]} />
      </OptionsMenu>
    </span>
  );
}

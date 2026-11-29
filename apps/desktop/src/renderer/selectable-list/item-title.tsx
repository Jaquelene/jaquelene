import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { DeleteMenuItem } from "#renderer/selectable-list/delete-menu-item.tsx";
import type { DeletePrompt } from "#renderer/selectable-list/delete-prompt.ts";
import type { ListItem } from "#renderer/selectable-list/list-item.ts";

interface Props {
  items: readonly ListItem[];
  openId: string | undefined;
  deletePrompt: DeletePrompt;
}

export function ItemTitle({ items, openId, deletePrompt }: Props) {
  const item = items.find(({ id }) => id === openId);
  if (!item) return null;

  return (
    <Menu.Root>
      <Menu.Trigger className="interactive flex h-7 max-w-full items-center gap-1.5 rounded-lg px-2 -outline-offset-2">
        <span className="truncate">{item.name}</span>
        <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4 shrink-0 text-muted" />
      </Menu.Trigger>
      <Menu.Content>
        <DeleteMenuItem prompt={deletePrompt} items={[item]} />
      </Menu.Content>
    </Menu.Root>
  );
}

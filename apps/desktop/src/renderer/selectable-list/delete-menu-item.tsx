import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import type { DeletePrompt } from "#renderer/selectable-list/delete-prompt.ts";
import type { ListItem } from "#renderer/selectable-list/list-item.ts";

interface Props {
  prompt: DeletePrompt;
  items: readonly ListItem[];
}

export function DeleteMenuItem({ prompt, items }: Props) {
  const count = items.length;
  const noun = prompt.getNoun(count);

  return (
    <Menu.Item onClick={() => prompt.open(items)}>
      <HugeiconsIcon icon={Delete02Icon} />
      {count === 1 ? `Delete ${noun}` : `Delete ${count} ${noun}`}
    </Menu.Item>
  );
}

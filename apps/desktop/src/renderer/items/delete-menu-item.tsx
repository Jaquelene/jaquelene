import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import type { FinalFocus } from "#renderer/final-focus.ts";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

interface Props {
  deletePrompt: DeletePrompt;
  items: readonly ListItem[];
  finalFocus?: FinalFocus;
}

export function DeleteMenuItem({ deletePrompt, items, finalFocus }: Props) {
  const count = items.length;
  const noun = deletePrompt.getNoun(count);

  return (
    <Menu.Item onClick={() => deletePrompt.open(items, finalFocus)}>
      <HugeiconsIcon icon={Delete02Icon} />
      {count === 1 ? `Delete ${noun}` : `Delete ${count} ${noun}`}
    </Menu.Item>
  );
}

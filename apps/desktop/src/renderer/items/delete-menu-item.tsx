import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import type { FinalFocus } from "#renderer/final-focus.ts";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

interface ActionProps {
  deletePrompt: DeletePrompt;
  count: number;
  onClick: () => void;
}

export function DeleteMenuAction({ deletePrompt, count, onClick }: ActionProps) {
  const noun = deletePrompt.getNoun(count);
  return (
    <Menu.Item onClick={onClick}>
      <HugeiconsIcon icon={Delete02Icon} />
      {count === 1 ? `Delete ${noun}` : `Delete ${formatCount(count)} ${noun}`}
    </Menu.Item>
  );
}

interface Props {
  deletePrompt: DeletePrompt;
  items: readonly ListItem[];
  finalFocus?: FinalFocus;
}

export function DeleteMenuItem({ deletePrompt, items, finalFocus }: Props) {
  return (
    <DeleteMenuAction
      deletePrompt={deletePrompt}
      count={items.length}
      onClick={() => deletePrompt.open(items, finalFocus)}
    />
  );
}

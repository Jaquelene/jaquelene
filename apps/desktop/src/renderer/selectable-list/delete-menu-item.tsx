import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";

interface Props {
  noun: string;
  count?: number;
  onClick: () => void;
}

export function DeleteMenuItem({ noun, count = 1, onClick }: Props) {
  return (
    <Menu.Item onClick={onClick}>
      <HugeiconsIcon icon={Delete02Icon} />
      {count === 1 ? `Delete ${noun}` : `Delete ${count} ${noun}s`}
    </Menu.Item>
  );
}

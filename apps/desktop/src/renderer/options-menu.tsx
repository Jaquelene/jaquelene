import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ReactNode, RefObject } from "react";

interface Props {
  label: string;
  triggerRef?: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
}

export function OptionsMenu({ label, triggerRef, children }: Props) {
  return (
    <Menu.Root>
      <Tooltip.Root>
        <Tooltip.Trigger
          render={<Menu.Trigger ref={triggerRef} render={<IconButton aria-label={label} />} />}
        >
          <HugeiconsIcon icon={MoreHorizontalIcon} />
        </Tooltip.Trigger>
        <Tooltip.Content>Options</Tooltip.Content>
      </Tooltip.Root>
      <Menu.Content>{children}</Menu.Content>
    </Menu.Root>
  );
}

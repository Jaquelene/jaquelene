import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import type { ComponentProps, ReactNode, RefObject } from "react";

interface Props
  extends
    Pick<ComponentProps<typeof Menu.Content>, "align">,
    Pick<ComponentProps<typeof Menu.Root>, "onOpenChange"> {
  label: string;
  triggerRef?: RefObject<HTMLButtonElement | null>;
  children: ReactNode;
}

export function OptionsMenu({ label, triggerRef, align, onOpenChange, children }: Props) {
  return (
    <Menu.Root onOpenChange={onOpenChange}>
      <Menu.Trigger ref={triggerRef} render={<IconButton aria-label={label} />}>
        <HugeiconsIcon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
      <Menu.Content align={align}>{children}</Menu.Content>
    </Menu.Root>
  );
}

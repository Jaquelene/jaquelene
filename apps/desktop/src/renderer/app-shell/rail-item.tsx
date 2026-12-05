import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Kbd } from "@jaquelene/ui/kbd";
import { type Shortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ComponentProps } from "react";

interface Props extends Omit<ComponentProps<typeof Nav.RailItem>, "icon"> {
  icon: IconSvgElement;
  shortcut?: Shortcut | undefined;
}

export function RailItem({ icon, shortcut, ...props }: Props) {
  const item = (
    <Nav.RailItem
      {...props}
      icon={<HugeiconsIcon icon={icon} />}
      aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
    />
  );
  if (!shortcut) return item;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={item} />
      <Tooltip.Content side="right">
        {props.label}
        <Kbd shortcut={shortcut} />
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

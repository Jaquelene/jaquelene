import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Kbd } from "@jaquelene/ui/kbd";
import { type Shortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ComponentProps } from "react";

interface Props extends Omit<ComponentProps<typeof Nav.IconItem>, "aria-label"> {
  label: string;
  icon: IconSvgElement;
  shortcut?: Shortcut | undefined;
}

export function RailItem({ label, icon, shortcut, ...props }: Props) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Nav.IconItem
            {...props}
            aria-label={label}
            aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
          />
        }
      >
        <HugeiconsIcon icon={icon} />
      </Tooltip.Trigger>
      <Tooltip.Content side="right">
        {label}
        {shortcut && <Kbd shortcut={shortcut} />}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

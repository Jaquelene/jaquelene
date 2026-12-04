import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Kbd } from "@jaquelene/ui/kbd";
import { type Shortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link } from "@tanstack/react-router";

interface Props {
  to: "/assistant" | "/images" | "/library" | "/settings";
  label: string;
  icon: IconSvgElement;
  shortcut?: Shortcut;
}

export function SectionLink({ to, label, icon, shortcut }: Props) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Nav.IconItem
            aria-label={label}
            aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
            render={<Link to={to} />}
          />
        }
      >
        <HugeiconsIcon icon={icon} />
      </Tooltip.Trigger>
      <Tooltip.Content>
        {label}
        {shortcut && <Kbd shortcut={shortcut} />}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

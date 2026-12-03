import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Kbd } from "@jaquelene/ui/kbd";
import { type Shortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatchRoute } from "@tanstack/react-router";
import { back, ReturnLink } from "#renderer/app-shell/back-link.tsx";

interface Props {
  to: "/agent" | "/images" | "/library" | "/settings";
  label: string;
  icon: IconSvgElement;
  shortcut?: Shortcut;
}

export function SectionLink(section: Props) {
  const matchRoute = useMatchRoute();
  const isOpen = matchRoute({ to: section.to, fuzzy: true, pending: true }) !== false;
  const { label, icon, shortcut } = isOpen ? back : section;
  const link = isOpen ? <ReturnLink /> : <Link to={section.to} />;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Nav.IconItem
            aria-label={label}
            aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
            render={link}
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

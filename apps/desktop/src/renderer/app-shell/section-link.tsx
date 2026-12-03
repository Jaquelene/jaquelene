import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { type Shortcut, shortcutAria, shortcutLabel } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatch } from "@tanstack/react-router";
import { back, ReturnLink } from "#renderer/app-shell/back-link.tsx";

interface Props {
  to: "/agent" | "/library" | "/settings";
  label: string;
  icon: IconSvgElement;
  shortcut?: Shortcut;
}

export function SectionLink(section: Props) {
  const isOpen = useMatch({
    from: section.to,
    shouldThrow: false,
    select: () => true,
  });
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
        {shortcut && <Tooltip.Shortcut>{shortcutLabel(shortcut)}</Tooltip.Shortcut>}
      </Tooltip.Content>
    </Tooltip.Root>
  );
}

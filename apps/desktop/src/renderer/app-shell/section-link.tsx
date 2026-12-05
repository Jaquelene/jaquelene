import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Kbd } from "@jaquelene/ui/kbd";
import { type Shortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatches } from "@tanstack/react-router";
import type { SectionId } from "#renderer/app-shell/section-pages.ts";
import { findSection } from "#renderer/app-shell/section.ts";

interface Props {
  to: "/" | "/scenarios" | "/assistant" | "/files" | "/documents" | "/settings";
  section?: SectionId;
  label: string;
  icon: IconSvgElement;
  shortcut?: Shortcut;
}

export function SectionLink({ to, section, label, icon, shortcut }: Props) {
  const current = useMatches({
    select: (matches) => findSection(matches)?.routeId === (section ?? to),
  });

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Nav.IconItem
            aria-label={label}
            aria-keyshortcuts={shortcut && shortcutAria(shortcut)}
            aria-current={current ? "page" : undefined}
            render={<Link to={to} />}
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

import type { IconSvgElement } from "@hugeicons/react";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { Link, useMatches } from "@tanstack/react-router";
import { RailItem } from "#renderer/app-shell/rail-item.tsx";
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
    <RailItem
      label={label}
      icon={icon}
      shortcut={shortcut}
      aria-current={current ? "page" : undefined}
      render={<Link to={to} />}
    />
  );
}

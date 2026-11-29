import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatch } from "@tanstack/react-router";
import { backToApp } from "#renderer/app-shell/back-to-app.tsx";

interface Props {
  to: "/library" | "/settings";
  label: string;
  icon: IconSvgElement;
}

export function SectionLink(section: Props) {
  const isOpen = useMatch({
    from: section.to,
    shouldThrow: false,
    select: () => true,
  });
  const { to, label, icon } = isOpen ? backToApp : section;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Nav.IconItem
            aria-label={label}
            render={<Link to={to} activeOptions={{ exact: true }} />}
          />
        }
      >
        <HugeiconsIcon icon={icon} />
      </Tooltip.Trigger>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

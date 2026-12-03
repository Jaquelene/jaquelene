import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatch } from "@tanstack/react-router";
import { back, useReturnHref } from "#renderer/app-shell/back-link.tsx";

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
  const returnHref = useReturnHref();
  const { label, icon } = isOpen ? back : section;
  const link = isOpen ? <Link to="." href={returnHref} /> : <Link to={section.to} />;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<Nav.IconItem aria-label={label} render={link} />}>
        <HugeiconsIcon icon={icon} />
      </Tooltip.Trigger>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

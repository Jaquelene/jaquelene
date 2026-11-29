import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Settings01Icon from "@hugeicons-pro/core-stroke-rounded/Settings01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link, useMatch } from "@tanstack/react-router";

const openSettings = { to: "/settings", label: "Settings", icon: Settings01Icon } as const;
const backToApp = { to: "/", label: "Back to app", icon: ArrowLeft01Icon } as const;

export function SettingsLink() {
  const inSettings = useMatch({
    from: "/settings",
    shouldThrow: false,
    select: () => true,
  });
  const { to, label, icon } = inSettings ? backToApp : openSettings;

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

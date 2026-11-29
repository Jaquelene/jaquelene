import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Link } from "@tanstack/react-router";

export function SettingsSidebar() {
  return (
    <Shell.SidebarContent>
      <Nav.Root aria-label="Settings">
        <Nav.Item render={<Link to="/" activeOptions={{ exact: true }} />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Back to app
        </Nav.Item>
        <Nav.Group>
          <Nav.GroupLabel>General</Nav.GroupLabel>
          <Nav.Item render={<Link to="/settings/appearance" />}>
            <HugeiconsIcon icon={PaintBoardIcon} />
            Appearance
          </Nav.Item>
        </Nav.Group>
      </Nav.Root>
    </Shell.SidebarContent>
  );
}

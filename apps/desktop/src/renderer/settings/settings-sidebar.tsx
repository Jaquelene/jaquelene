import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import DashboardSpeed02Icon from "@hugeicons-pro/core-stroke-rounded/DashboardSpeed02Icon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";

export function SettingsSidebar() {
  return (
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
        <Nav.Item render={<Link to="/settings/disk" />}>
          <HugeiconsIcon icon={HardDriveIcon} />
          Disk
        </Nav.Item>
        <Nav.Item render={<Link to="/settings/updates" />}>
          <HugeiconsIcon icon={RefreshDotIcon} />
          Updates
        </Nav.Item>
      </Nav.Group>
      <Nav.Group>
        <Nav.GroupLabel>AI</Nav.GroupLabel>
        <Nav.Item render={<Link to="/settings/providers" />}>
          <HugeiconsIcon icon={Plug01Icon} />
          Providers
        </Nav.Item>
        <Nav.Item render={<Link to="/settings/chat" />}>
          <HugeiconsIcon icon={BubbleChatIcon} />
          Chat
        </Nav.Item>
        <Nav.Item render={<Link to="/settings/usage" />}>
          <HugeiconsIcon icon={DashboardSpeed02Icon} />
          Usage
        </Nav.Item>
      </Nav.Group>
    </Nav.Root>
  );
}

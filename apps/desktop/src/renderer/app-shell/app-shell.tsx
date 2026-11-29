import Home01Icon from "@hugeicons-pro/core-stroke-rounded/Home01Icon";
import SidebarLeftIcon from "@hugeicons-pro/core-stroke-rounded/SidebarLeftIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Link, Outlet, useMatches } from "@tanstack/react-router";
import { useSidebar } from "#renderer/app-shell/use-sidebar.ts";

export function AppShell() {
  const sidebar = useSidebar();
  const title = useMatches({ select: (matches) => matches.at(-1)?.staticData.title });

  return (
    <Shell.Root sidebar={sidebar}>
      <Shell.Sidebar>
        <Shell.SidebarHeader>Jaquelene</Shell.SidebarHeader>
        <Shell.SidebarContent>
          <Nav.Root aria-label="Main">
            <Nav.Item render={<Link to="/" />}>
              <HugeiconsIcon icon={Home01Icon} />
              Home
            </Nav.Item>
          </Nav.Root>
        </Shell.SidebarContent>
      </Shell.Sidebar>
      <Shell.Panel>
        <Shell.PanelHeader>
          <Shell.SidebarToggle title="Toggle sidebar ([)">
            <HugeiconsIcon icon={SidebarLeftIcon} />
          </Shell.SidebarToggle>
          <h1 className="truncate font-medium">{title}</h1>
        </Shell.PanelHeader>
        <Shell.PanelContent>
          <Outlet />
        </Shell.PanelContent>
      </Shell.Panel>
    </Shell.Root>
  );
}

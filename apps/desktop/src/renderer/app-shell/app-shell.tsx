import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Link, Outlet, useMatches } from "@tanstack/react-router";
import { House, PanelLeft } from "lucide-react";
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
              <House />
              Home
            </Nav.Item>
          </Nav.Root>
        </Shell.SidebarContent>
      </Shell.Sidebar>
      <Shell.Panel>
        <Shell.PanelHeader>
          <Shell.SidebarToggle title="Toggle sidebar ([)">
            <PanelLeft />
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

import SidebarLeftIcon from "@hugeicons-pro/core-stroke-rounded/SidebarLeftIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Shell } from "@jaquelene/ui/shell";
import { Outlet, useMatches } from "@tanstack/react-router";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";
import { useSidebar } from "#renderer/app-shell/use-sidebar.ts";
import { useApplyPointerCursors } from "#renderer/preferences/pointer-cursors.ts";

export function AppShell() {
  useApplyPointerCursors();
  const sidebar = useSidebar();
  const title = useMatches({ select: (matches) => matches.at(-1)?.staticData.title });
  const sectionSidebar = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.sidebar)?.staticData.sidebar,
  });

  return (
    <Shell.Root sidebar={sidebar}>
      <Shell.Sidebar>
        <Shell.SidebarHeader>Jaquelene</Shell.SidebarHeader>
        {sectionSidebar ?? <MainSidebar />}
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

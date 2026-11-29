import PanelLeftIcon from "@hugeicons-pro/core-stroke-rounded/PanelLeftIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Outlet, useMatches } from "@tanstack/react-router";
import { HistoryControls } from "#renderer/app-shell/history-controls.tsx";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";
import { toggleShortcut, useSidebar } from "#renderer/app-shell/use-sidebar.ts";
import { useApplyPointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { SettingsLink } from "#renderer/settings/settings-link.tsx";

export function AppShell() {
  useApplyPointerCursors();
  const sidebar = useSidebar();
  const title = useMatches({ select: (matches) => matches.at(-1)?.staticData.title });
  const sectionSidebar = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.sidebar)?.staticData.sidebar,
  });

  return (
    <Tooltip.Provider>
      <Shell.Root sidebar={sidebar}>
        <Shell.Sidebar>
          <Shell.SidebarHeader />
          {sectionSidebar ?? <MainSidebar />}
          <Shell.SidebarFooter>
            <Nav.Root aria-label="App">
              <SettingsLink />
            </Nav.Root>
          </Shell.SidebarFooter>
        </Shell.Sidebar>
        <Shell.Panel>
          <Shell.PanelHeader>
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <Shell.SidebarToggle
                    aria-label="Toggle sidebar"
                    aria-keyshortcuts={toggleShortcut}
                  />
                }
              >
                <HugeiconsIcon icon={PanelLeftIcon} />
              </Tooltip.Trigger>
              <Tooltip.Content side="bottom">
                Toggle sidebar
                <Tooltip.Shortcut>{toggleShortcut}</Tooltip.Shortcut>
              </Tooltip.Content>
            </Tooltip.Root>
            <HistoryControls />
            <h1 className="truncate font-medium">{title}</h1>
          </Shell.PanelHeader>
          <Shell.PanelContent>
            <Outlet />
          </Shell.PanelContent>
        </Shell.Panel>
      </Shell.Root>
    </Tooltip.Provider>
  );
}

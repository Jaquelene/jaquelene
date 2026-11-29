import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import PanelLeftIcon from "@hugeicons-pro/core-stroke-rounded/PanelLeftIcon";
import Settings01Icon from "@hugeicons-pro/core-stroke-rounded/Settings01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Toaster } from "@jaquelene/ui/toast";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Outlet, useMatches } from "@tanstack/react-router";
import { HistoryControls } from "#renderer/app-shell/history-controls.tsx";
import { SectionLink } from "#renderer/app-shell/section-link.tsx";
import { useAnnounceReady } from "#renderer/app-shell/use-announce-ready.ts";
import { sidebarShortcut, useSidebar } from "#renderer/app-shell/use-sidebar.ts";
import { useApplyChatTextStyle } from "#renderer/chats/text-style.ts";
import { CommandPalette } from "#renderer/command-palette/command-palette.tsx";
import { useApplyPointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { UpdateAnnouncement } from "#renderer/updater/update-announcement.ts";
import { UpdateButton } from "#renderer/updater/update-button.tsx";

export function AppShell() {
  useAnnounceReady();
  useApplyPointerCursors();
  useApplyChatTextStyle();
  const sidebar = useSidebar();
  const title = useMatches({ select: (matches) => matches.at(-1)?.staticData.title });
  const section = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.sidebar),
  });

  return (
    <Tooltip.Provider>
      <Shell.Root sidebar={sidebar}>
        <Shell.Sidebar>
          <Shell.SidebarContent
            key={section?.routeId}
            data-scroll-restoration-id={section?.routeId}
          >
            {section?.staticData.sidebar}
          </Shell.SidebarContent>
          <Shell.SidebarFooter>
            <Nav.Root aria-label="App" className="grid-flow-col">
              <SectionLink to="/settings" label="Settings" icon={Settings01Icon} />
              <SectionLink to="/library" label="Library" icon={BookOpen01Icon} />
            </Nav.Root>
            <UpdateButton />
          </Shell.SidebarFooter>
        </Shell.Sidebar>
        <Shell.Panel>
          <Shell.PanelHeader>
            <Tooltip.Root>
              <Tooltip.Trigger
                render={
                  <Shell.SidebarToggle
                    aria-label="Toggle sidebar"
                    aria-keyshortcuts={sidebarShortcut}
                  />
                }
              >
                <HugeiconsIcon icon={PanelLeftIcon} />
              </Tooltip.Trigger>
              <Tooltip.Content side="bottom">
                Toggle sidebar
                <Tooltip.Shortcut>{sidebarShortcut}</Tooltip.Shortcut>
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
      <CommandPalette />
      <UpdateAnnouncement />
      <Toaster closeIcon={<HugeiconsIcon icon={Cancel01Icon} />} />
    </Tooltip.Provider>
  );
}

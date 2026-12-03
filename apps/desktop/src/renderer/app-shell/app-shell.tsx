import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PanelLeftIcon from "@hugeicons-pro/core-stroke-rounded/PanelLeftIcon";
import Settings01Icon from "@hugeicons-pro/core-stroke-rounded/Settings01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { useConfineHeldPress } from "@jaquelene/ui/held-press";
import { Kbd } from "@jaquelene/ui/kbd";
import { shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Toaster } from "@jaquelene/ui/toast";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Outlet, useMatches } from "@tanstack/react-router";
import { settingsShortcut } from "#bridge/shortcuts.ts";
import { AgentButton } from "#renderer/agent/agent-button.tsx";
import { AgentPanel } from "#renderer/agent/agent-panel.tsx";
import { DeleteAgentChatsDialog } from "#renderer/agent/delete-agent-chats-dialog.tsx";
import { useAppliedChanges } from "#renderer/agent/use-applied-changes.ts";
import { HistoryControls } from "#renderer/app-shell/history-controls.tsx";
import { PageTitle } from "#renderer/app-shell/page-title.tsx";
import { SectionLink } from "#renderer/app-shell/section-link.tsx";
import { findSection } from "#renderer/app-shell/section.ts";
import { useAnnounceReady } from "#renderer/app-shell/use-announce-ready.ts";
import { sidebarShortcut, useSidebar } from "#renderer/app-shell/use-sidebar.ts";
import { ImagePicker } from "#renderer/assets/image-picker.tsx";
import { DeleteCampaignsDialog } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { CommandPalette } from "#renderer/command-palette/command-palette.tsx";
import { PaletteButton } from "#renderer/command-palette/palette-button.tsx";
import { DeleteDocumentsDialog } from "#renderer/documents/delete-documents-dialog.tsx";
import { DocumentDialog } from "#renderer/documents/document-dialog.tsx";
import { useApplyInterfaceSize } from "#renderer/preferences/interface-size.ts";
import { useApplyPointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { useSettingsCommand } from "#renderer/settings/use-settings-command.ts";
import { UpdateAnnouncement } from "#renderer/updater/update-announcement.ts";
import { UpdateButton } from "#renderer/updater/update-button.tsx";

export function AppShell() {
  useAnnounceReady();
  useAppliedChanges();
  useConfineHeldPress();
  useApplyInterfaceSize();
  useApplyPointerCursors();
  useSettingsCommand();
  const sidebar = useSidebar();
  const section = useMatches({ select: findSection });

  return (
    <Tooltip.Provider>
      <Shell.Root sidebar={sidebar}>
        <Shell.Sidebar>
          <Shell.SidebarHeader>
            <PaletteButton mode="create" />
            <PaletteButton mode="search" />
          </Shell.SidebarHeader>
          <Shell.SidebarContent
            key={section?.routeId}
            data-scroll-restoration-id={section?.routeId}
          >
            {section?.staticData.sidebar}
          </Shell.SidebarContent>
          <Shell.SidebarFooter>
            <Nav.Root aria-label="App" className="flex">
              <SectionLink
                to="/settings"
                label="Settings"
                icon={Settings01Icon}
                shortcut={settingsShortcut}
              />
              <SectionLink to="/library" label="Library" icon={BookOpen01Icon} />
              <SectionLink to="/agent" label="Agent" icon={Navigation03Icon} />
            </Nav.Root>
            <UpdateButton />
          </Shell.SidebarFooter>
        </Shell.Sidebar>
        <Shell.Column className="relative">
          <Shell.Panel className="mb-0">
            <Shell.PanelHeader>
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <Shell.SidebarToggle
                      aria-label="Toggle sidebar"
                      aria-keyshortcuts={shortcutAria(sidebarShortcut)}
                    />
                  }
                >
                  <HugeiconsIcon icon={PanelLeftIcon} />
                </Tooltip.Trigger>
                <Tooltip.Content side="bottom">
                  Toggle sidebar
                  <Kbd shortcut={sidebarShortcut} />
                </Tooltip.Content>
              </Tooltip.Root>
              <HistoryControls />
              <PageTitle />
            </Shell.PanelHeader>
            <Shell.PanelContent>
              <Outlet />
            </Shell.PanelContent>
          </Shell.Panel>
          <Shell.Footer>
            <AgentButton />
          </Shell.Footer>
          <AgentPanel />
        </Shell.Column>
      </Shell.Root>
      <CommandPalette />
      <DocumentDialog />
      <ImagePicker />
      <DeleteAgentChatsDialog />
      <DeleteCampaignsDialog />
      <DeleteDocumentsDialog />
      <UpdateAnnouncement />
      <Toaster closeIcon={<HugeiconsIcon icon={Cancel01Icon} />} />
    </Tooltip.Provider>
  );
}

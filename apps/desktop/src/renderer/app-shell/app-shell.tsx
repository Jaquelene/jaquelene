import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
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
import { Outlet } from "@tanstack/react-router";
import { settingsShortcut } from "#bridge/shortcuts.ts";
import { HistoryControls } from "#renderer/app-shell/history-controls.tsx";
import { PageTitle } from "#renderer/app-shell/page-title.tsx";
import { SectionLink } from "#renderer/app-shell/section-link.tsx";
import { useAnnounceReady } from "#renderer/app-shell/use-announce-ready.ts";
import { sidebarShortcut, useSidebar } from "#renderer/app-shell/use-sidebar.ts";
import { ImagePicker } from "#renderer/assets/image-picker.tsx";
import { ImageViewer } from "#renderer/assets/image-viewer.tsx";
import { assistantIcon } from "#renderer/assistant/assistant-icon.ts";
import { DeleteAssistantChatsDialog } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { useAppliedChanges } from "#renderer/assistant/use-applied-changes.ts";
import { useAssistantShortcut } from "#renderer/assistant/use-assistant-shortcut.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { DeleteCampaignsDialog } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { KnowledgeDialog } from "#renderer/chats/knowledge-dialog.tsx";
import { CommandPalette } from "#renderer/command-palette/command-palette.tsx";
import { PaletteButton } from "#renderer/command-palette/palette-button.tsx";
import { DeleteDocumentsDialog } from "#renderer/documents/delete-documents-dialog.tsx";
import { DocumentDialog } from "#renderer/documents/document-dialog.tsx";
import { documentsIcon } from "#renderer/documents/documents-icon.ts";
import { DeleteFilesDialog } from "#renderer/files/delete-files-dialog.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { NameDialog } from "#renderer/name-dialog.tsx";
import { useApplyInterfaceSize } from "#renderer/preferences/interface-size.ts";
import { useApplyPointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { DeleteScenariosDialog } from "#renderer/scenarios/delete-scenarios-dialog.tsx";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { useSettingsCommand } from "#renderer/settings/use-settings-command.ts";
import { useApplyTheme } from "#renderer/theme/theme.ts";
import { UpdateAnnouncement } from "#renderer/updater/update-announcement.ts";
import { UpdateButton } from "#renderer/updater/update-button.tsx";

export function AppShell() {
  useAnnounceReady();
  useAssistantShortcut();
  useAppliedChanges();
  useConfineHeldPress();
  useApplyInterfaceSize();
  useApplyPointerCursors();
  useApplyTheme();
  useSettingsCommand();
  const sidebar = useSidebar();

  return (
    <Tooltip.Provider>
      <Shell.Root sidebar={sidebar}>
        <Shell.Rail>
          <div className="mb-3 grid gap-1">
            <PaletteButton mode="create" />
            <PaletteButton mode="search" />
          </div>
          <Nav.Root aria-label="App" className="flex flex-1 flex-col items-center gap-1">
            <SectionLink to="/" section="/_main" label="Campaigns" icon={campaignIcon} />
            <SectionLink to="/scenarios" label="Scenarios" icon={scenarioIcon} />
            <SectionLink to="/documents" label="Documents" icon={documentsIcon} />
            <SectionLink to="/files" label="Files" icon={filesIcon} />
            <SectionLink to="/assistant" label="Assistant" icon={assistantIcon} />
            <div className="mt-auto grid gap-1">
              <UpdateButton />
              <SectionLink
                to="/settings"
                label="Settings"
                icon={Settings01Icon}
                shortcut={settingsShortcut}
              />
            </div>
          </Nav.Root>
        </Shell.Rail>
        <Shell.Sidebar>
          <Shell.SidebarHeader />
          <Shell.SidebarContentSlot />
        </Shell.Sidebar>
        <Shell.Column>
          <Shell.Panel>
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
        </Shell.Column>
      </Shell.Root>
      <CommandPalette />
      <DocumentDialog />
      <KnowledgeDialog />
      <ImagePicker />
      <ImageViewer />
      <DeleteAssistantChatsDialog />
      <DeleteCampaignsDialog />
      <DeleteDocumentsDialog />
      <DeleteFilesDialog />
      <DeleteScenariosDialog />
      <NameDialog />
      <UpdateAnnouncement />
      <Toaster closeIcon={<HugeiconsIcon icon={Cancel01Icon} />} />
    </Tooltip.Provider>
  );
}

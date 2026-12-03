import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { Nav } from "@jaquelene/ui/nav";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { openSettingsChannel } from "#bridge/channel.ts";
import { isCommandPaletteOpen } from "#renderer/command-palette/command-palette-state.ts";
import {
  closeSettings,
  openSettings,
  settingsDialog,
} from "#renderer/settings/settings-dialog-state.ts";
import { settingsPages, settingsSections } from "#renderer/settings/settings-pages.ts";
import { useStore } from "#renderer/store.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

export function SettingsDialog() {
  const router = useRouter();
  const { isOpen, page } = useStore(settingsDialog);
  const { label, component: Page } = settingsPages[page];

  useEffect(() => router.subscribe("onBeforeNavigate", closeSettings), [router]);
  useMenuCommand(openSettingsChannel, () => {
    isCommandPaletteOpen.set(false);
    void openSettings();
  });

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeSettings()}>
      <Dialog.Content
        aria-label="Settings"
        className="grid h-180 max-h-full w-232 grid-cols-[13rem_minmax(0,1fr)]"
      >
        <Nav.Root
          aria-label="Settings pages"
          className="content-start border-r border-line px-2 pb-2"
        >
          {settingsSections.map((section) => (
            <Nav.Group key={section.label}>
              <Nav.GroupLabel>{section.label}</Nav.GroupLabel>
              {section.pages.map((id) => (
                <Nav.Item
                  key={id}
                  render={<button type="button" />}
                  aria-current={id === page ? "page" : undefined}
                  onClick={() => void openSettings(id)}
                >
                  <HugeiconsIcon icon={settingsPages[id].icon} />
                  {settingsPages[id].label}
                </Nav.Item>
              ))}
            </Nav.Group>
          ))}
        </Nav.Root>
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)]">
          <header className="flex h-12 items-center gap-1 px-3">
            <h2 className="mr-auto min-w-0 truncate pl-1 font-medium">{label}</h2>
            <TooltipButton label="Close" onClick={closeSettings}>
              <HugeiconsIcon icon={Cancel01Icon} />
            </TooltipButton>
          </header>
          <ScrollArea key={page} contentClassName="flex flex-col px-6 pb-8">
            <Page />
          </ScrollArea>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

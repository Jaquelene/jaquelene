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
      <Dialog.Content aria-label="Settings" fill className="grid grid-cols-[13rem_minmax(0,1fr)]">
        <Nav.Root aria-label="Settings pages" className="content-start px-2 pt-10 pb-2">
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
        <div className="surface-panel my-2 mr-2 grid min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-xl">
          <header className="flex h-12 items-center justify-end px-3">
            <TooltipButton label="Close" onClick={closeSettings}>
              <HugeiconsIcon icon={Cancel01Icon} />
            </TooltipButton>
          </header>
          <ScrollArea key={page} contentClassName="mx-auto flex max-w-2xl flex-col px-6 pb-8">
            <h2 className="pb-4 font-medium">{label}</h2>
            <Page />
          </ScrollArea>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

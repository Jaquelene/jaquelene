import { useRouter } from "@tanstack/react-router";
import { settingsChannel } from "#bridge/channel.ts";
import { getReturnHref, sectionPages } from "#renderer/app-shell/section-pages.ts";
import { isCommandPaletteOpen } from "#renderer/command-palette/command-palette-state.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

export function useSettingsCommand() {
  const router = useRouter();

  useMenuCommand(settingsChannel, () => {
    isCommandPaletteOpen.set(false);
    const pending = router.state.status === "pending";
    if (router.matchRoute({ to: "/settings" }, { fuzzy: true, pending })) {
      void router.navigate({ href: getReturnHref(sectionPages.get()) });
    } else {
      void router.navigate({ to: "/settings" });
    }
  });
}

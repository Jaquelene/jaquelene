import { useRouter } from "@tanstack/react-router";
import { openSettingsChannel } from "#bridge/channel.ts";
import { isCommandPaletteOpen } from "#renderer/command-palette/command-palette-state.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

export function useSettingsShortcut() {
  const router = useRouter();

  useMenuCommand(openSettingsChannel, () => {
    isCommandPaletteOpen.set(false);
    const pending = router.state.status === "pending";
    if (router.matchRoute({ to: "/settings" }, { fuzzy: true, pending })) return;
    void router.navigate({ to: "/settings" });
  });
}

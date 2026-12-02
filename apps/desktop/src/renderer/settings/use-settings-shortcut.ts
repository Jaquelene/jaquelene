import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { settingsChannel } from "#bridge/channel.ts";
import { isCommandPaletteOpen } from "#renderer/command-palette/command-palette-state.ts";

export function useSettingsShortcut() {
  const router = useRouter();

  useEffect(() => {
    function onMessage({ source, data }: MessageEvent) {
      if (source !== window || data?.type !== settingsChannel) return;
      isCommandPaletteOpen.set(false);
      const pending = router.state.status === "pending";
      if (router.matchRoute({ to: "/settings" }, { fuzzy: true, pending })) return;
      void router.navigate({ to: "/settings" });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);
}

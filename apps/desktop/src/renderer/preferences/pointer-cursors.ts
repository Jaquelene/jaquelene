import { useLayoutEffect } from "react";
import { displaySettings } from "#bridge/display.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

export const pointerCursors = settingStore(displaySettings.pointerCursors);

export function useApplyPointerCursors() {
  const enabled = useStore(pointerCursors);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-pointer-cursors", enabled);
  }, [enabled]);
}

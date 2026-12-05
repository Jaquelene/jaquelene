import { useLayoutEffect } from "react";
import { displaySettings } from "#bridge/display.ts";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function useApplyPointerCursors() {
  const enabled = useSetting(displaySettings.pointerCursors).value;

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-pointer-cursors", enabled);
  }, [enabled]);
}

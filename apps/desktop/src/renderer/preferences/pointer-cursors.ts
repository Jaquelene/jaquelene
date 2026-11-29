import { useLayoutEffect } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export const pointerCursors = createPreference<boolean>("appearance.pointerCursors", false);

export function useApplyPointerCursors() {
  const [enabled] = usePreference(pointerCursors);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-pointer-cursors", enabled);
  }, [enabled]);
}

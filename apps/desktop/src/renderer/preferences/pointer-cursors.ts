import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export const pointerCursors = createPreference("appearance.pointerCursors", Schema.Boolean, false);

export function useApplyPointerCursors() {
  const [enabled] = usePreference(pointerCursors);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-pointer-cursors", enabled);
  }, [enabled]);
}

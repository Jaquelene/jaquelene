import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const pointerCursors = createPreference("appearance.pointerCursors", Schema.Boolean, false);

export function useApplyPointerCursors() {
  const enabled = useStore(pointerCursors);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-pointer-cursors", enabled);
  }, [enabled]);
}

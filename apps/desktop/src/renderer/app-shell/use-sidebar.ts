import { Shell } from "@jaquelene/ui/shell";
import { Schema } from "effect";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { isShortcutKeyDown, useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export const sidebarShortcut = "[";

const collapsedPreference = createPreference("sidebar.collapsed", Schema.Boolean, false);
const widthPreference = createPreference("sidebar.width", Schema.Number, Shell.defaultSidebarWidth);

export function useSidebar() {
  const [collapsed, onCollapsedChange] = usePreference(collapsedPreference);
  const [width, onWidthChange] = usePreference(widthPreference);

  useWindowKeyDown((event) => {
    if (event.key !== sidebarShortcut || event.metaKey || event.ctrlKey) return;
    if (!isShortcutKeyDown(event)) return;
    onCollapsedChange(!collapsed);
  });

  return { collapsed, onCollapsedChange, width, onWidthChange };
}

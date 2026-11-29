import { Shell } from "@jaquelene/ui/shell";
import { Schema } from "effect";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export const sidebarShortcut = "[";

const collapsedPreference = createPreference("sidebar.collapsed", Schema.Boolean, false);
const widthPreference = createPreference("sidebar.width", Schema.Number, Shell.defaultSidebarWidth);
const shortcutExclusions = "input, textarea, select, [contenteditable], [role=dialog], [role=menu]";

export function useSidebar() {
  const [collapsed, onCollapsedChange] = usePreference(collapsedPreference);
  const [width, onWidthChange] = usePreference(widthPreference);

  useWindowKeyDown((event) => {
    if (event.key !== sidebarShortcut || event.metaKey || event.ctrlKey || event.repeat) return;
    if (event.target instanceof Element && event.target.closest(shortcutExclusions)) return;
    onCollapsedChange(!collapsed);
  });

  return { collapsed, onCollapsedChange, width, onWidthChange };
}

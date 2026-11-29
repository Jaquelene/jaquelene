import { Shell } from "@jaquelene/ui/shell";
import { useEffect, useEffectEvent } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export const sidebarShortcut = "[";

const collapsedPreference = createPreference<boolean>("sidebar.collapsed", false);
const widthPreference = createPreference<number>("sidebar.width", Shell.defaultSidebarWidth);
const shortcutExclusions = "input, textarea, select, [contenteditable], [role=dialog], [role=menu]";

export function useSidebar() {
  const [collapsed, onCollapsedChange] = usePreference(collapsedPreference);
  const [width, onWidthChange] = usePreference(widthPreference);

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== sidebarShortcut || event.metaKey || event.ctrlKey || event.repeat) return;
    if (event.target instanceof Element && event.target.closest(shortcutExclusions)) return;
    onCollapsedChange(!collapsed);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return { collapsed, onCollapsedChange, width, onWidthChange };
}

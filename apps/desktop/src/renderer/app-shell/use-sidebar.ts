import type { Shortcut } from "@jaquelene/ui/keyboard";
import { Shell } from "@jaquelene/ui/shell";
import { Schema } from "effect";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export const sidebarShortcut: Shortcut = { key: "[" };

const collapsedPreference = createPreference("sidebar.collapsed", Schema.Boolean, false);
const widthPreference = createPreference("sidebar.width", Schema.Number, Shell.defaultSidebarWidth);

export function useSidebar() {
  const [collapsed, onCollapsedChange] = usePreference(collapsedPreference);
  const [width, onWidthChange] = usePreference(widthPreference);

  useShortcut(sidebarShortcut, () => onCollapsedChange(!collapsed));

  return { collapsed, onCollapsedChange, width, onWidthChange };
}

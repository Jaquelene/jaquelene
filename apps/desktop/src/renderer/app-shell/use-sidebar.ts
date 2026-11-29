import { Shell } from "@jaquelene/ui/shell";
import { useEffect, useEffectEvent, useState } from "react";

const collapsedKey = "sidebar.collapsed";
const widthKey = "sidebar.width";
const shortcutExclusions = "input, textarea, select, [contenteditable], [role=dialog]";

export function useSidebar() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(collapsedKey) === "true");
  const [width, setWidth] = useState(
    () => Number(localStorage.getItem(widthKey)) || Shell.defaultSidebarWidth,
  );

  function onCollapsedChange(nextCollapsed: boolean) {
    setCollapsed(nextCollapsed);
    localStorage.setItem(collapsedKey, String(nextCollapsed));
  }

  function onWidthChange(nextWidth: number) {
    setWidth(nextWidth);
    localStorage.setItem(widthKey, String(nextWidth));
  }

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "[" || event.metaKey || event.ctrlKey || event.repeat) return;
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

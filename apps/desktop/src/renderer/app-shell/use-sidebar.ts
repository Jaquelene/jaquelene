import type { Shortcut } from "@jaquelene/ui/keyboard";
import { Shell } from "@jaquelene/ui/shell";
import { useLocation, useMatches } from "@tanstack/react-router";
import { Schema } from "effect";
import { useState } from "react";
import { useEscape } from "#renderer/escape.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { useMediaQuery } from "#renderer/use-media-query.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export const sidebarShortcut: Shortcut = { key: "[" };

const minPageWidth = 560;
const widthPreference = createPreference("sidebar.width", Schema.Number, Shell.defaultSidebarWidth);

export function useSidebar() {
  const [width, onWidthChange] = usePreference(widthPreference);
  const isImmersive = useMatches({
    select: (matches) => matches.some(({ staticData }) => staticData.immersive),
  });
  const isNarrow = useMediaQuery(`(width < ${width + minPageWidth}px)`);
  const pathname = useLocation({ select: (location) => location.pathname });
  const [peek, setPeek] = useState({ open: false, pathname });
  const floating = isImmersive || isNarrow;
  const open = floating && peek.open && peek.pathname === pathname;

  function onOpenChange(next: boolean) {
    setPeek({ open: next, pathname });
  }

  useShortcut(sidebarShortcut, () => {
    if (floating) onOpenChange(!open);
  });
  useEscape(open, () => onOpenChange(false));

  return { floating, open, onOpenChange, width, onWidthChange };
}

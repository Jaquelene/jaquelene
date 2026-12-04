import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { createStore } from "#renderer/store.ts";

export const commandPaletteModes = {
  create: {
    shortcut: { key: "n", command: true },
    label: "Create",
    placeholder: "Create…",
    icon: Add01Icon,
  },
  search: {
    shortcut: { key: "k", command: true },
    label: "Search",
    placeholder: "Search or jump to…",
    icon: Search01Icon,
  },
  campaigns: {
    shortcut: { key: "o", command: true },
    label: "Go to campaign",
    placeholder: "Search or jump to…",
    icon: CompassIcon,
  },
} as const;

export type CommandPaletteMode = keyof typeof commandPaletteModes;

export const isCommandPaletteOpen = createStore(false);
export const commandPaletteMode = createStore<CommandPaletteMode>("search");

export function openCommandPalette(mode: CommandPaletteMode) {
  commandPaletteMode.set(mode);
  isCommandPaletteOpen.set(true);
}

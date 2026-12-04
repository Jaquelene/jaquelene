import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { type CommandPaletteMode, commandPaletteShortcuts } from "#bridge/command-palette.ts";
import { createStore } from "#renderer/store.ts";

export const commandPaletteModes = {
  create: {
    shortcut: commandPaletteShortcuts.create,
    label: "Create",
    placeholder: "Create…",
    icon: Add01Icon,
  },
  search: {
    shortcut: commandPaletteShortcuts.search,
    label: "Search",
    placeholder: "Search or jump to…",
    icon: Search01Icon,
  },
  campaigns: {
    shortcut: commandPaletteShortcuts.campaigns,
    label: "Go to campaign",
    placeholder: "Search or jump to…",
    icon: CompassIcon,
  },
} as const satisfies Record<CommandPaletteMode, object>;

export const isCommandPaletteOpen = createStore(false);
export const commandPaletteMode = createStore<CommandPaletteMode>("search");

export function openCommandPalette(mode: CommandPaletteMode) {
  commandPaletteMode.set(mode);
  isCommandPaletteOpen.set(true);
}

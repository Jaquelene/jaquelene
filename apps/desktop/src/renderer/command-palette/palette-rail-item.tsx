import type { CommandPaletteMode } from "#bridge/command-palette.ts";
import { RailItem } from "#renderer/app-shell/rail-item.tsx";
import {
  commandPaletteModes,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";

export function PaletteRailItem({ mode }: { mode: CommandPaletteMode }) {
  const { shortcut, label, icon } = commandPaletteModes[mode];

  return (
    <RailItem
      label={label}
      icon={icon}
      shortcut={shortcut}
      render={<button type="button" />}
      onClick={() => openCommandPalette(mode)}
    />
  );
}

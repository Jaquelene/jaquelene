import { HugeiconsIcon } from "@hugeicons/react";
import { commandShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import {
  type CommandPaletteMode,
  commandPaletteModes,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";

export function PaletteButton({ mode }: { mode: CommandPaletteMode }) {
  const { key, label, icon } = commandPaletteModes[mode];
  return (
    <TooltipButton
      label={label}
      shortcut={commandShortcut(key.toUpperCase())}
      side="bottom"
      onClick={() => openCommandPalette(mode)}
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

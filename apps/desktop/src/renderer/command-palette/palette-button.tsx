import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { CommandPaletteMode } from "#bridge/command-palette.ts";
import {
  commandPaletteModes,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";

export function PaletteButton({ mode }: { mode: CommandPaletteMode }) {
  const { shortcut, label, icon } = commandPaletteModes[mode];
  return (
    <TooltipButton
      label={label}
      shortcut={shortcut}
      side="bottom"
      onClick={() => openCommandPalette(mode)}
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import {
  type CommandPaletteMode,
  commandPaletteModes,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";

export function PaletteButton({ mode }: { mode: CommandPaletteMode }) {
  const { key, label, icon } = commandPaletteModes[mode];
  const shortcutKey = key.toUpperCase();

  return (
    <TooltipButton
      label={label}
      shortcut={`⌘${shortcutKey}`}
      side="bottom"
      aria-keyshortcuts={`Meta+${shortcutKey}`}
      onClick={() => openCommandPalette(mode)}
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

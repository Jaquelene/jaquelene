import { HugeiconsIcon } from "@hugeicons/react";
import { describeCommandShortcut, labelCommandShortcut } from "@jaquelene/ui/keyboard";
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
      shortcut={labelCommandShortcut(shortcutKey)}
      side="bottom"
      aria-keyshortcuts={describeCommandShortcut(shortcutKey)}
      onClick={() => openCommandPalette(mode)}
    >
      <HugeiconsIcon icon={icon} />
    </TooltipButton>
  );
}

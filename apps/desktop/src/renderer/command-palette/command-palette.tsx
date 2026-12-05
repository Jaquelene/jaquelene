import { CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import { commandPaletteChannel } from "#bridge/channel.ts";
import { type CommandPaletteMode, isCommandPaletteMode } from "#bridge/command-palette.ts";
import {
  commandPaletteMode,
  commandPaletteModes,
  isCommandPaletteOpen,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";
import { useCommandGroups } from "#renderer/command-palette/use-command-groups.tsx";
import { useStore } from "#renderer/store.ts";
import { useMenuCommand } from "#renderer/use-menu-command.ts";

const otherPopups = "[role=dialog], [role=menu], [role=listbox]";

export function CommandPalette() {
  const isOpen = useStore(isCommandPaletteOpen);
  const mode = useStore(commandPaletteMode);

  useMenuCommand(commandPaletteChannel, (pressedMode) => {
    if (!isCommandPaletteMode(pressedMode)) return;
    if (!isOpen && document.activeElement?.closest(otherPopups)) return;
    if (isOpen && mode === pressedMode) isCommandPaletteOpen.set(false);
    else openCommandPalette(pressedMode);
  });

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => isCommandPaletteOpen.set(open)}>
      <Dialog.Content aria-label={commandPaletteModes[mode].label} className="w-160">
        <Commands key={mode} mode={mode} />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function Commands({ mode }: { mode: CommandPaletteMode }) {
  const [query, setQuery] = useState("");
  const groups = useCommandGroups(mode, query.trim());

  return (
    <CommandList
      placeholder={commandPaletteModes[mode].placeholder}
      emptyMessage="No matches"
      query={query}
      onQueryChange={setQuery}
      groups={groups}
      onChoose={(command) => {
        if (!command.staysOpen) isCommandPaletteOpen.set(false);
        command.run();
      }}
    />
  );
}

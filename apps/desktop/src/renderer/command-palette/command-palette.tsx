import { CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import {
  type CommandPaletteMode,
  commandPaletteMode,
  commandPaletteModes,
  isCommandPaletteOpen,
  openCommandPalette,
} from "#renderer/command-palette/command-palette-state.ts";
import { useCommandGroups } from "#renderer/command-palette/use-command-groups.tsx";
import { useStore } from "#renderer/store.ts";
import { useShortcuts } from "#renderer/use-shortcut.ts";

const otherPopups = "[role=dialog], [role=menu], [role=listbox]";
const modes = Object.keys(commandPaletteModes) as CommandPaletteMode[];
const shortcuts = modes.map((mode) => commandPaletteModes[mode].shortcut);

export function CommandPalette() {
  const isOpen = useStore(isCommandPaletteOpen);
  const mode = useStore(commandPaletteMode);

  useShortcuts(shortcuts, (index, event) => {
    const pressedMode = modes[index];
    if (!pressedMode) return;
    if (!isOpen && event.target instanceof Element && event.target.closest(otherPopups)) return;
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
      emptyMessage="No results"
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

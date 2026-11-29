import { CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import { isCommandPaletteOpen } from "#renderer/command-palette/is-open.ts";
import { useCommandGroups } from "#renderer/command-palette/use-command-groups.tsx";
import { useStore } from "#renderer/store.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const otherPopups = "[role=dialog], [role=menu], [role=listbox]";

export function CommandPalette() {
  const isOpen = useStore(isCommandPaletteOpen);

  useWindowKeyDown((event) => {
    if (event.key !== "k" || !event.metaKey || event.ctrlKey || event.altKey || event.repeat) {
      return;
    }
    if (!isOpen && event.target instanceof Element && event.target.closest(otherPopups)) return;
    event.preventDefault();
    isCommandPaletteOpen.set(!isOpen);
  });

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => isCommandPaletteOpen.set(open)}>
      <Dialog.Content aria-label="Search" className="w-160">
        <Commands />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function Commands() {
  const [query, setQuery] = useState("");
  const groups = useCommandGroups(query.trim());

  return (
    <CommandList
      placeholder="Search or jump to…"
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups}
      onChoose={(command) => {
        isCommandPaletteOpen.set(false);
        command.run();
      }}
    />
  );
}

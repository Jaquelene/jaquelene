import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import FolderMoveToIcon from "@hugeicons-pro/core-stroke-rounded/FolderMoveToIcon";
import { imageStem } from "@jaquelene/imaging/formats";
import { type EntryKind, type EntrySummary, getEntryName } from "#bridge/entries.ts";
import { renameDocument } from "#renderer/documents/documents.ts";
import { deletePromptFor } from "#renderer/files/delete-entries-dialog.tsx";
import { renameFile } from "#renderer/files/files.ts";
import { renameFolder } from "#renderer/files/folders.ts";
import { moveDialog } from "#renderer/files/move-dialog.tsx";
import type { ItemCommand } from "#renderer/items/item-command.tsx";
import { renameCommand } from "#renderer/items/rename-command.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

function toListItem(entry: EntrySummary) {
  return { id: entry.id, name: getEntryName(entry) };
}

const renameCommands: Readonly<Record<EntryKind, ItemCommand<EntrySummary>>> = {
  folder: renameCommand("folder", toListItem, renameFolder),
  document: renameCommand("document", toListItem, renameDocument),
  image: renameCommand("image", toListItem, renameFile, imageStem),
};

export const entryCommands: readonly ItemCommand<EntrySummary>[] = [
  {
    ...renameCommands.document,
    run: (entries, finalFocus) => {
      const [entry] = entries;
      if (entry) renameCommands[entry.kind].run(entries, finalFocus);
    },
  },
  {
    id: "move",
    label: "Move",
    menuLabel: () => "Move to…",
    icon: FolderMoveToIcon,
    run: (entries) => moveDialog.openWithPayload(entries),
  },
  {
    id: "delete",
    label: "Delete",
    menuLabel: (count) => (count === 1 ? "Delete" : `Delete ${formatCount(count)} items`),
    icon: Delete02Icon,
    shortcut: { key: "Backspace", command: true },
    run: (entries, finalFocus) =>
      deletePromptFor(entries).open(entries.map(toListItem), finalFocus),
  },
];

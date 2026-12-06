import FolderAddIcon from "@hugeicons-pro/core-stroke-rounded/FolderAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Command, CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { toasts } from "@jaquelene/ui/toast";
import { useState } from "react";
import type { EntrySummary } from "#bridge/entries.ts";
import { createFolderPaths, folderSubtree, getFolderName } from "#bridge/folders.ts";
import { search } from "#bridge/search.ts";
import { moveEntries } from "#renderer/files/entries.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { createFolder, folders, rootFolderName } from "#renderer/files/folders.ts";
import { useStore } from "#renderer/store.ts";

export const moveDialog = Dialog.createHandle<readonly EntrySummary[]>();

const folderIcon = <HugeiconsIcon icon={entryIcons.folder} />;

export function MoveDialog() {
  return (
    <Dialog.Root handle={moveDialog}>
      {({ payload: entries }) =>
        entries && (
          <Dialog.Content aria-label="Move to folder" className="w-160">
            <MoveOptions entries={entries} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function MoveOptions({ entries }: { entries: readonly EntrySummary[] }) {
  const [query, setQuery] = useState("");
  const list = useStore(folders) ?? [];
  const ids = entries.map(({ id }) => id);
  const moving = folderSubtree(
    list,
    entries.flatMap(({ kind, id }) => (kind === "folder" ? [id] : [])),
  );
  const name = query.trim();
  const pathOf = createFolderPaths(list);

  function moveTo(folderId: string | null) {
    moveDialog.close();
    moveEntries(ids, folderId).catch(() => toasts.add({ title: "Couldn’t move them. Try again." }));
  }

  function moveToNew() {
    moveDialog.close();
    createFolder(name, null)
      .then((folderId) => moveEntries(ids, folderId))
      .catch(() => toasts.add({ title: "Couldn’t create the folder. Try again." }));
  }

  const destinations: Command[] = [
    {
      id: "root",
      label: rootFolderName,
      icon: <HugeiconsIcon icon={filesIcon} />,
      run: () => moveTo(null),
    },
    ...list
      .filter(({ id }) => !moving.has(id))
      .map((folder) => ({
        id: folder.id,
        label: getFolderName(folder),
        detail: pathOf(folder.parentId),
        icon: folderIcon,
        run: () => moveTo(folder.id),
      })),
  ];
  const creating: Command[] =
    name === ""
      ? []
      : [
          {
            id: "new",
            label: `New folder “${name}”`,
            icon: <HugeiconsIcon icon={FolderAddIcon} />,
            run: moveToNew,
          },
        ];

  return (
    <CommandList
      placeholder="Move to…"
      emptyMessage="No folders match"
      query={query}
      onQueryChange={setQuery}
      groups={[{ items: [...search(destinations, name, Infinity), ...creating] }]}
      onChoose={(command) => command.run()}
    />
  );
}

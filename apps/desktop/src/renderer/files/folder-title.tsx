import { getFolderName } from "#bridge/folders.ts";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { useFolderTrail, useOpenFolderId } from "#renderer/files/folders.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function FolderTitle() {
  const folderId = useOpenFolderId();
  const folder = useFolderTrail(folderId).at(-1);
  const trail = <FolderTrail folderId={folderId} />;
  if (!folder) return trail;
  const name = getFolderName(folder);
  return (
    <ItemTitle
      item={{ kind: "folder", id: folder.id, name: folder.name }}
      name={name}
      commands={entryCommands}
    >
      {trail}
    </ItemTitle>
  );
}

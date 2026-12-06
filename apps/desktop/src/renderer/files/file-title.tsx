import { Breadcrumbs } from "@jaquelene/ui/breadcrumbs";
import { getEntryName } from "#bridge/entries.ts";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function FileTitle() {
  const file = useOpenFile();
  if (!file) return null;
  const name = getEntryName(file);
  const entry = { kind: file.kind, id: file.id, name: file.name };

  return (
    <ItemTitle item={entry} name={name} commands={entryCommands}>
      <FolderTrail folderId={file.folderId}>
        <Breadcrumbs.Item render={<span />} aria-current="page">
          <span className="truncate">{name}</span>
        </Breadcrumbs.Item>
      </FolderTrail>
    </ItemTitle>
  );
}

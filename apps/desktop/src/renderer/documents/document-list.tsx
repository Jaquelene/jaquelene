import type { RefObject } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { compareText } from "#renderer/compare-text.ts";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { FolderDialog } from "#renderer/documents/folder-dialog.tsx";
import {
  type FiledItem,
  FolderHeading,
  MoveToFolderItems,
} from "#renderer/documents/folder-menus.tsx";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function DocumentList({ focusWhenEmpty }: Props) {
  const items: FiledItem[] = (useStore(documents) ?? [])
    .map(({ id, name, folder }) => ({ id, name: getDocumentName({ name }), folder }))
    .sort((a, b) => compareText(a.folder ?? "", b.folder ?? "") || compareText(a.name, b.name));
  const folderIds = new Map<string, string[]>();
  for (const { id, folder } of items) {
    if (folder === null) continue;
    const ids = folderIds.get(folder);
    if (ids) ids.push(id);
    else folderIds.set(folder, [id]);
  }

  return (
    <>
      <SelectableList
        label="Documents"
        items={items}
        openId={useOpenDocumentId()}
        getLink={documentLink}
        focusWhenEmpty={focusWhenEmpty}
        deletePrompt={deleteDocumentsPrompt}
        renderHeading={({ folder }, previous) =>
          folder !== null &&
          folder !== previous?.folder && (
            <FolderHeading folder={folder} documentIds={folderIds.get(folder) ?? []} />
          )
        }
        renderMenuItems={(targets) => (
          <MoveToFolderItems items={targets} folders={[...folderIds.keys()]} />
        )}
      />
      <FolderDialog />
    </>
  );
}

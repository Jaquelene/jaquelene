import type { RefObject } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function DocumentList({ focusWhenEmpty }: Props) {
  const list = useStore(documents) ?? [];

  return (
    <SelectableList
      label="Documents"
      items={list
        .map((document) => ({ id: document.id, name: getDocumentName(document) }))
        .sort((a, b) => compare(a.name, b.name))}
      openId={useOpenDocumentId()}
      getLink={documentLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteDocumentsPrompt}
    />
  );
}

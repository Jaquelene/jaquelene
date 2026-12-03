import { linkOptions } from "@tanstack/react-router";
import type { RefObject } from "react";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { getDocumentName } from "#bridge/documents.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

function getLink(documentId: string) {
  return linkOptions({ to: "/library/documents/$documentId", params: { documentId } });
}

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
      getLink={getLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteDocumentsPrompt}
    />
  );
}

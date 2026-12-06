import { CommandList } from "@jaquelene/ui/command-list";
import { useState } from "react";
import type { ListedDocument } from "#bridge/documents.ts";
import { search } from "#bridge/search.ts";
import { toDocumentCommand } from "#renderer/documents/document-command.tsx";
import { useFolderPath } from "#renderer/files/folders.ts";

interface Props {
  documents: readonly ListedDocument[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (documentId: string) => void;
}

export function DocumentOptions({ documents, usedIds, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const folderPath = useFolderPath();
  const options = documents.map((document) =>
    toDocumentCommand(document, folderPath(document.folderId), () => onSelect(document.id)),
  );

  function findOptions(isUsed: boolean) {
    const candidates = options.filter(({ id }) => usedIds.has(id) === isUsed);
    return search(candidates, query.trim());
  }

  const groups = [
    { label: "Used before", items: findOptions(true) },
    { label: "Documents", items: findOptions(false) },
  ];

  return (
    <CommandList
      placeholder="Choose a document…"
      emptyMessage={query.trim() ? "No documents match" : "No documents to choose"}
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => command.run()}
    />
  );
}

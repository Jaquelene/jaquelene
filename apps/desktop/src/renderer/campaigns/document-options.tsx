import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { useState } from "react";
import { type DocumentSummary, getDocumentName } from "#bridge/documents.ts";
import { search } from "#renderer/search.ts";

interface Props {
  documents: readonly DocumentSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (documentId: string) => void;
}

export function DocumentOptions({ documents, usedIds, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const options = documents.map((document) => ({
    id: document.id,
    label: getDocumentName(document),
    icon: <HugeiconsIcon icon={FileTextIcon} />,
    run: () => onSelect(document.id),
  }));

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
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => command.run()}
    />
  );
}

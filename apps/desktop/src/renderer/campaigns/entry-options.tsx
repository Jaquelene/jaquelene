import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { useState } from "react";
import { getEntryName, type EntrySummary } from "#bridge/entries.ts";
import { search } from "#renderer/search.ts";

interface Props {
  entries: readonly EntrySummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (entryId: string) => void;
}

export function EntryOptions({ entries, usedIds, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const options = entries.map((entry) => ({
    id: entry.id,
    label: getEntryName(entry),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => onSelect(entry.id),
  }));

  function findOptions(isUsed: boolean) {
    const candidates = options.filter(({ id }) => usedIds.has(id) === isUsed);
    return search(candidates, query.trim());
  }

  const groups = [
    { label: "Used before", items: findOptions(true) },
    { label: "Entries", items: findOptions(false) },
  ];

  return (
    <CommandList
      placeholder="Choose an entry…"
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => command.run()}
    />
  );
}

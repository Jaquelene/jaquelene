import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { search } from "#renderer/search.ts";

interface Props {
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (noteId: string) => void;
}

export function NoteOptions({ notes, usedIds, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const options = notes.map((note) => ({
    id: note.id,
    label: getNoteName(note),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => onSelect(note.id),
  }));

  function findOptions(isUsed: boolean) {
    const candidates = options.filter(({ id }) => usedIds.has(id) === isUsed);
    return search(candidates, query.trim());
  }

  const groups = [
    { label: "Used before", items: findOptions(true) },
    { label: "Notes", items: findOptions(false) },
  ];

  return (
    <CommandList
      placeholder="Choose a note…"
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => command.run()}
    />
  );
}

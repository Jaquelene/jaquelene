import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { search } from "#renderer/search.ts";

interface Props {
  placeholder: string;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  canClear: boolean;
  onSelect: (noteId: string | null) => void;
  onCreate: (name: string) => void;
  onClose: () => void;
}

export function NoteOptions({
  placeholder,
  notes,
  usedIds,
  canClear,
  onSelect,
  onCreate,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");
  const name = query.trim();

  const choices = notes.map((note) => ({
    id: note.id,
    label: getNoteName(note),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => onSelect(note.id),
  }));
  const newNote = {
    id: "new",
    label: name === "" ? "New note" : `Create “${name}”`,
    icon: <HugeiconsIcon icon={NoteAddIcon} />,
    run: () => onCreate(name),
  };
  const none = {
    id: "none",
    label: "None",
    icon: <HugeiconsIcon icon={Cancel01Icon} />,
    run: () => onSelect(null),
  };

  function findChoices(isUsed: boolean) {
    const candidates = choices.filter(({ id }) => usedIds.has(id) === isUsed);
    return search(candidates, name);
  }

  const groups = [
    { label: "Used before", items: findChoices(true) },
    { label: "Notes", items: findChoices(false) },
    { label: "Actions", items: canClear && name === "" ? [newNote, none] : [newNote] },
  ];

  return (
    <CommandList
      placeholder={placeholder}
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => {
        onClose();
        command.run();
      }}
    />
  );
}

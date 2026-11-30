import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { createNote } from "#renderer/notes/notes.ts";
import { search } from "#renderer/search.ts";

export interface NoteOptionsProps {
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (noteId: string | null) => void;
}

interface Props extends NoteOptionsProps {
  placeholder: string;
  canClear: boolean;
  onClose: () => void;
}

export function NoteOptions({ notes, usedIds, placeholder, canClear, onSelect, onClose }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const name = query.trim();

  async function create() {
    const { id: noteId, saved } = createNote(name);
    if (!(await saved)) return;
    onSelect(noteId);
    await navigate({ to: "/library/notes/$noteId", params: { noteId } });
  }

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
    run: () => void create(),
  };
  const none = {
    id: "none",
    label: "None",
    icon: <HugeiconsIcon icon={Cancel01Icon} />,
    run: () => onSelect(null),
  };

  const groups = [
    {
      label: "Used before",
      items: search(
        choices.filter(({ id }) => usedIds.has(id)),
        name,
      ),
    },
    {
      label: "Notes",
      items: search(
        choices.filter(({ id }) => !usedIds.has(id)),
        name,
      ),
    },
    { label: "Actions", items: canClear && name === "" ? [none, newNote] : [newNote] },
  ];

  return (
    <CommandList
      placeholder={placeholder}
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => {
        command.run();
        onClose();
      }}
    />
  );
}

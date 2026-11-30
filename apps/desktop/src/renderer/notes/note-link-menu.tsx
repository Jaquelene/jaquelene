import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertLink, type Trigger } from "@jaquelene/markdown/editor";
import { useContext, useState } from "react";
import { defaultNoteName, getNoteName, getNoteUrl } from "#bridge/notes.ts";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { EditingNoteId } from "#renderer/notes/editing-note-id.ts";
import { createNote, notes } from "#renderer/notes/notes.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

export function NoteLinkMenu({ trigger }: { trigger: Trigger }) {
  const [isNaming, setIsNaming] = useState(false);
  const editingId = useContext(EditingNoteId);
  const allNotes = useStore(notes) ?? [];
  const query = trigger.query.trim();

  if (isNaming) {
    const name = query || defaultNoteName;
    const create: Choice = {
      id: "create",
      label: `Create “${name}”`,
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      choose: () => trigger.replace(insertLink(name, getNoteUrl(createNote(query).id))),
    };
    return (
      <TriggerMenu trigger={trigger} groups={[{ label: "Name the new note", choices: [create] }]} />
    );
  }

  const linkable = allNotes
    .filter(({ id }) => id !== editingId)
    .map((note) => ({ id: note.id, label: getNoteName(note) }));
  const matches = search(linkable, query).map(({ id, label }) => ({
    id,
    label,
    icon: <HugeiconsIcon icon={Note01Icon} />,
    choose: () => trigger.replace(insertLink(label, getNoteUrl(id))),
  }));

  const newNote: Choice = {
    id: "new",
    label: "New note…",
    icon: <HugeiconsIcon icon={NoteAddIcon} />,
    isFallback: true,
    choose: () => setIsNaming(true),
  };

  return (
    <TriggerMenu trigger={trigger} groups={[{ label: "Notes", choices: [...matches, newNote] }]} />
  );
}

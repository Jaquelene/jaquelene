import { linkOptions } from "@tanstack/react-router";
import type { RefObject } from "react";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { getNoteName } from "#bridge/notes.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

function getLink(noteId: string) {
  return linkOptions({ to: "/library/notes/$noteId", params: { noteId } });
}

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function NoteList({ focusWhenEmpty }: Props) {
  const list = useStore(notes) ?? [];

  return (
    <SelectableList
      label="Notes"
      items={list
        .map((note) => ({ id: note.id, name: getNoteName(note) }))
        .sort((a, b) => compare(a.name, b.name))}
      openId={useOpenNoteId()}
      getLink={getLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteNotesPrompt}
    />
  );
}

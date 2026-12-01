import { useEffect, useState } from "react";
import type { Note } from "#bridge/notes.ts";
import { noteDialog } from "#renderer/notes/note-dialog-state.ts";
import { loadNote } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export function useNoteText(noteId: string | undefined) {
  const { isOpen: isEditing } = useStore(noteDialog);
  const [note, setNote] = useState<Note>();

  useEffect(() => {
    if (noteId === undefined || isEditing) return undefined;

    const controller = new AbortController();
    const { signal } = controller;
    loadNote(noteId, signal).then(
      (openNote) => {
        if (!signal.aborted) setNote(openNote?.get());
      },
      () => {
        if (!signal.aborted) setNote(undefined);
      },
    );
    return () => controller.abort();
  }, [noteId, isEditing]);

  return note?.id === noteId ? note?.text : undefined;
}

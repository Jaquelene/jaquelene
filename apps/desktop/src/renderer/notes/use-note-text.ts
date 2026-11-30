import { useEffect, useState } from "react";
import { type Note, replaceNoteLinks } from "#bridge/notes.ts";
import { loadNote, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export function useNoteText(noteId: string) {
  const namedNotes = useStore(notes) ?? [];
  const [note, setNote] = useState<Note>();

  useEffect(() => {
    const controller = new AbortController();
    loadNote(noteId, controller.signal).then(
      (openNote) => setNote(openNote?.get()),
      () => undefined,
    );
    return () => controller.abort();
  }, [noteId]);

  return note?.id === noteId ? replaceNoteLinks(note.text, namedNotes).trim() : "";
}

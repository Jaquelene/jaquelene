import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

export function NoteTitle() {
  const openNoteId = useOpenNoteId();
  const note = useStore(notes)?.find(({ id }) => id === openNoteId);
  return note && getNoteName(note);
}

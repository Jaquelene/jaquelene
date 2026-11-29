import { useParams } from "@tanstack/react-router";
import { notes, toListItem } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export function useOpenNoteId() {
  return useParams({ strict: false, select: ({ noteId }) => noteId });
}

export function useOpenNote() {
  const openNoteId = useOpenNoteId();
  const note = useStore(notes)?.find(({ id }) => id === openNoteId);
  return note && toListItem(note);
}

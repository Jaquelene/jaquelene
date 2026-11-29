import { useOpenNote } from "#renderer/notes/use-open-note.ts";

export function NoteTitle() {
  return useOpenNote()?.name;
}

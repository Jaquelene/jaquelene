import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { useNoteItems } from "#renderer/notes/use-note-items.ts";
import { ItemTitle } from "#renderer/selectable-list/item-title.tsx";

export function NoteTitle() {
  return <ItemTitle {...useNoteItems()} deletePrompt={deleteNotesPrompt} />;
}

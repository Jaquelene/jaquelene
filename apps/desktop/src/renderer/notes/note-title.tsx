import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { defaultNoteName, getNoteName } from "#bridge/notes.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

export function NoteTitle() {
  const openId = useOpenNoteId();
  const note = useStore(notes)?.find(({ id }) => id === openId);
  if (!note) return defaultNoteName;
  return <ItemTitle id={note.id} name={getNoteName(note)} deletePrompt={deleteNotesPrompt} />;
}

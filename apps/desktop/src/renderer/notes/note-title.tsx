import { PlayButton } from "#renderer/campaigns/play-button.tsx";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { getNoteName } from "#bridge/notes.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

export function NoteTitle() {
  const openId = useOpenNoteId();
  const note = useStore(notes)?.find(({ id }) => id === openId);
  if (!note) return null;

  const item = { id: note.id, name: getNoteName(note) };
  return (
    <ItemTitle {...item} deletePrompt={deleteNotesPrompt}>
      <PlayButton key={note.id} {...item} />
    </ItemTitle>
  );
}

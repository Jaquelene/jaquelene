import type { ReactNode } from "react";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { getNoteName } from "#bridge/notes.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  renderAction: (item: ListItem) => ReactNode;
}

export function NoteTitle({ renderAction }: Props) {
  const openId = useOpenNoteId();
  const note = useStore(notes)?.find(({ id }) => id === openId);
  if (!note) return null;

  const item = { id: note.id, name: getNoteName(note) };
  return (
    <ItemTitle {...item} deletePrompt={deleteNotesPrompt}>
      {renderAction(item)}
    </ItemTitle>
  );
}

import { Link } from "@tanstack/react-router";
import { deleteNotesDialog } from "#renderer/notes/delete-notes-dialog.tsx";
import { notes, toListItem } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note.ts";
import { SelectableList } from "#renderer/selectable-list/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

function renderLink(noteId: string) {
  return <Link to="/library/notes/$noteId" params={{ noteId }} />;
}

export function NoteList() {
  const openNoteId = useOpenNoteId();
  const items = (useStore(notes) ?? []).map(toListItem).toSorted((a, b) => compare(a.name, b.name));

  return (
    <SelectableList
      label="Notes"
      noun="note"
      items={items}
      openId={openNoteId}
      renderLink={renderLink}
      onDelete={(targets) => deleteNotesDialog.openWithPayload(targets)}
    />
  );
}

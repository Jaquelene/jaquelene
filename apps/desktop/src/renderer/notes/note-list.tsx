import { Link } from "@tanstack/react-router";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { useNoteItems } from "#renderer/notes/use-note-items.ts";
import { SelectableList } from "#renderer/selectable-list/selectable-list.tsx";

function renderLink(noteId: string) {
  return <Link to="/library/notes/$noteId" params={{ noteId }} />;
}

export function NoteList() {
  return (
    <SelectableList
      {...useNoteItems()}
      label="Notes"
      renderLink={renderLink}
      deletePrompt={deleteNotesPrompt}
    />
  );
}

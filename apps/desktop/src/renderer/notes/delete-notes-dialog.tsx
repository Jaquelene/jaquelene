import { useNavigate } from "@tanstack/react-router";
import { deleteNotes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note.ts";
import { createDeleteDialog, DeleteDialog } from "#renderer/selectable-list/delete-dialog.tsx";

export const deleteNotesDialog = createDeleteDialog();

export function DeleteNotesDialog() {
  const navigate = useNavigate();
  const openNoteId = useOpenNoteId();

  async function deleteAndLeave(noteIds: string[]) {
    await deleteNotes(noteIds);
    if (openNoteId !== undefined && noteIds.includes(openNoteId)) {
      await navigate({ to: "/library", replace: true });
    }
  }

  return <DeleteDialog handle={deleteNotesDialog} noun="note" onDelete={deleteAndLeave} />;
}

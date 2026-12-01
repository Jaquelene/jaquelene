import { useNavigate } from "@tanstack/react-router";
import { LinkingNotesWarning } from "#renderer/notes/linking-notes-warning.tsx";
import { closeNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { deleteNotes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteNotesPrompt = createDeletePrompt("note");

export function DeleteNotesDialog() {
  const navigate = useNavigate();
  const openId = useOpenNoteId();

  async function deleteAndLeave(noteIds: string[]) {
    await deleteNotes(noteIds);
    closeNoteDialog();
    if (openId !== undefined && noteIds.includes(openId)) {
      await navigate({ to: "/library", replace: true });
    }
  }

  return (
    <DeleteDialog
      deletePrompt={deleteNotesPrompt}
      onDelete={deleteAndLeave}
      renderWarning={(items) => <LinkingNotesWarning items={items} />}
    />
  );
}

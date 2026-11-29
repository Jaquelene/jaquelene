import { useNavigate, useParams } from "@tanstack/react-router";
import { deleteNotes } from "#renderer/notes/notes.ts";
import { DeleteDialog } from "#renderer/selectable-list/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/selectable-list/delete-prompt.ts";

export const deleteNotesPrompt = createDeletePrompt("note");

export function DeleteNotesDialog() {
  const navigate = useNavigate();
  const openId = useParams({ strict: false, select: ({ noteId }) => noteId });

  async function deleteAndLeave(noteIds: string[]) {
    await deleteNotes(noteIds);
    if (openId !== undefined && noteIds.includes(openId)) {
      await navigate({ to: "/library", replace: true });
    }
  }

  return <DeleteDialog prompt={deleteNotesPrompt} onDelete={deleteAndLeave} />;
}

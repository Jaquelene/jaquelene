import { deleteNotesDialog } from "#renderer/notes/delete-notes-dialog.tsx";
import { useOpenNote } from "#renderer/notes/use-open-note.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { DeleteMenuItem } from "#renderer/selectable-list/delete-menu-item.tsx";

export function NoteOptions() {
  const note = useOpenNote();
  if (!note) return null;

  return (
    <OptionsMenu label="Note options" side="bottom">
      <DeleteMenuItem noun="note" onClick={() => deleteNotesDialog.openWithPayload([note])} />
    </OptionsMenu>
  );
}

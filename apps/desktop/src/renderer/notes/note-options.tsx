import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { useRef, useState } from "react";
import { DeleteNoteDialog } from "#renderer/notes/delete-note-dialog.tsx";
import { OptionsMenu } from "#renderer/options-menu.tsx";

export function NoteOptions({ noteId }: { noteId: string }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <OptionsMenu label="Note options" triggerRef={trigger}>
        <Menu.Item onClick={() => setDeleteDialogOpen(true)}>
          <HugeiconsIcon icon={Delete02Icon} />
          Delete
        </Menu.Item>
      </OptionsMenu>
      <DeleteNoteDialog
        noteId={noteId}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        finalFocus={trigger}
      />
    </>
  );
}

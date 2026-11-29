import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { useRef, useState } from "react";
import { DeleteNoteDialog } from "#renderer/notes/delete-note-dialog.tsx";

export function NoteOptions({ noteId }: { noteId: string }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Menu.Root>
        <Tooltip.Root>
          <Tooltip.Trigger
            render={
              <Menu.Trigger ref={trigger} render={<IconButton aria-label="Note options" />} />
            }
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Tooltip.Trigger>
          <Tooltip.Content>Options</Tooltip.Content>
        </Tooltip.Root>
        <Menu.Content align="end">
          <Menu.Item onClick={() => setDeleteDialogOpen(true)}>
            <HugeiconsIcon icon={Delete02Icon} />
            Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <DeleteNoteDialog
        noteId={noteId}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        finalFocus={trigger}
      />
    </>
  );
}

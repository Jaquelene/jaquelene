import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import type { NoteSummary } from "#bridge/notes.ts";
import { deleteNoteDialog } from "#renderer/notes/delete-note-dialog.tsx";
import { getNoteName } from "#renderer/notes/notes.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";

export function NoteItem({ note }: { note: NoteSummary }) {
  const name = getNoteName(note);
  const options = (
    <Menu.Item onClick={() => deleteNoteDialog.openWithPayload(note)}>
      <HugeiconsIcon icon={Delete02Icon} />
      Delete
    </Menu.Item>
  );

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={<Nav.Row />}>
        <Nav.Item
          className="pr-8"
          render={<Link to="/library/notes/$noteId" params={{ noteId: note.id }} />}
        >
          <span className="truncate">{name}</span>
        </Nav.Item>
        <Nav.RowAction>
          <OptionsMenu label={`Options for ${name}`}>{options}</OptionsMenu>
        </Nav.RowAction>
      </ContextMenu.Trigger>
      <ContextMenu.Content>{options}</ContextMenu.Content>
    </ContextMenu.Root>
  );
}

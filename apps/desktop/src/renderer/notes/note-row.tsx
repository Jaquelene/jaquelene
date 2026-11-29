import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { memo } from "react";

export const noteMenu = Menu.createHandle();

export function findNoteId(element: EventTarget | undefined) {
  if (!(element instanceof Element)) return undefined;
  return element.closest<HTMLElement>("[data-note-id]")?.dataset.noteId;
}

interface Props {
  id: string;
  name: string;
  menuOpen: boolean;
}

export const NoteRow = memo(function NoteRow({ id, name, menuOpen }: Props) {
  return (
    <Nav.Row active={menuOpen} data-note-id={id}>
      <Nav.Item render={<Link to="/library/notes/$noteId" params={{ noteId: id }} />}>
        <span className="truncate">{name}</span>
      </Nav.Item>
      <Menu.Trigger handle={noteMenu} render={<Nav.RowAction aria-label={`Options for ${name}`} />}>
        <HugeiconsIcon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
    </Nav.Row>
  );
});

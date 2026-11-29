import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { useState } from "react";
import type { NoteSummary } from "#bridge/notes.ts";
import { DeleteNoteDialog, deleteNoteDialog } from "#renderer/notes/delete-note-dialog.tsx";
import { findNoteId, noteMenu, NoteRow } from "#renderer/notes/note-row.tsx";
import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

export function NoteList() {
  const list = useStore(notes) ?? [];
  const sorted = list.toSorted((a, b) => compare(getNoteName(a), getNoteName(b)));
  const [menuNote, setMenuNote] = useState<NoteSummary>();
  const [menuOpen, setMenuOpen] = useState(false);

  function findNote(element: EventTarget | undefined) {
    const noteId = findNoteId(element);
    return list.find(({ id }) => id === noteId);
  }

  const menuItems = menuNote && (
    <Menu.Item onClick={() => deleteNoteDialog.openWithPayload(menuNote)}>
      <HugeiconsIcon icon={Delete02Icon} />
      Delete note
    </Menu.Item>
  );

  return (
    <>
      <ContextMenu.Root onOpenChange={setMenuOpen}>
        <ContextMenu.Trigger
          role="group"
          aria-label="Notes"
          className="grid grid-cols-1 gap-px pt-4"
          onContextMenu={(event) => {
            const note = findNote(event.target);
            if (note) setMenuNote(note);
            else event.preventBaseUIHandler();
          }}
        >
          {sorted.map((note) => (
            <NoteRow
              key={note.id}
              id={note.id}
              name={getNoteName(note)}
              menuOpen={menuOpen && note.id === menuNote?.id}
            />
          ))}
        </ContextMenu.Trigger>
        <ContextMenu.Content>{menuItems}</ContextMenu.Content>
      </ContextMenu.Root>
      <Menu.Root
        handle={noteMenu}
        onOpenChange={(open, { trigger }) => {
          if (open) setMenuNote(findNote(trigger));
          setMenuOpen(open);
        }}
      >
        <Menu.Content>{menuItems}</Menu.Content>
      </Menu.Root>
      <DeleteNoteDialog />
    </>
  );
}

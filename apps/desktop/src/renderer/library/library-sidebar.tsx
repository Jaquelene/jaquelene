import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useRef } from "react";
import { BackToApp } from "#renderer/app-shell/back-to-app.tsx";
import { SearchItem } from "#renderer/command-palette/search-item.tsx";
import { NoteList } from "#renderer/notes/note-list.tsx";
import { useOpenNewNote } from "#renderer/notes/use-open-new-note.ts";

export function LibrarySidebar() {
  const openNewNote = useOpenNewNote();
  const newNote = useRef<HTMLButtonElement>(null);

  return (
    <Nav.Root aria-label="Library">
      <BackToApp />
      <Nav.Item render={<button ref={newNote} type="button" />} onClick={openNewNote}>
        <HugeiconsIcon icon={NoteAddIcon} />
        New note
      </Nav.Item>
      <SearchItem />
      <NoteList focusWhenEmpty={newNote} />
    </Nav.Root>
  );
}

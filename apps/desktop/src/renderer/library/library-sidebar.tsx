import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useRef } from "react";
import { BackToApp } from "#renderer/app-shell/back-to-app.tsx";
import { EntryList } from "#renderer/entries/entry-list.tsx";
import { useOpenNewEntry } from "#renderer/entries/use-open-new-entry.ts";

export function LibrarySidebar() {
  const openNewEntry = useOpenNewEntry();
  const newEntry = useRef<HTMLButtonElement>(null);

  return (
    <Nav.Root aria-label="Library">
      <BackToApp />
      <Nav.Item render={<button ref={newEntry} type="button" />} onClick={openNewEntry}>
        <HugeiconsIcon icon={NoteAddIcon} />
        New entry
      </Nav.Item>
      <EntryList focusWhenEmpty={newEntry} />
    </Nav.Root>
  );
}

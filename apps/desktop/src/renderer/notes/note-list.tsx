import PlusSignIcon from "@hugeicons-pro/core-stroke-rounded/PlusSignIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Nav } from "@jaquelene/ui/nav";
import { toasts } from "@jaquelene/ui/toast";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Page } from "#renderer/app-shell/page.tsx";
import { createNote, getNoteName, notes } from "#renderer/notes/notes.ts";
import { createSearch } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

export function NoteList() {
  const navigate = useNavigate();
  const list = useStore(notes) ?? [];
  const [query, setQuery] = useState("");
  const matches = createSearch(query);
  const results = list.filter((note) => matches(getNoteName(note)));

  async function openNewNote() {
    try {
      const noteId = await createNote();
      await navigate({ to: "/library/notes/$noteId", params: { noteId } });
    } catch {
      toasts.add({ title: "Couldn’t create a note" });
    }
  }

  return (
    <Page>
      <div className="grid gap-4">
        <div className="flex gap-2">
          <input
            type="search"
            aria-label="Search notes"
            className="surface-control h-7 min-w-0 flex-1 appearance-none rounded-lg px-2.5 placeholder:text-muted"
            placeholder="Search notes…"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <Button onClick={openNewNote}>
            <HugeiconsIcon icon={PlusSignIcon} />
            New note
          </Button>
        </div>
        {results.length === 0 ? (
          <p className="px-2 text-muted">{query ? "No notes found" : "No notes yet"}</p>
        ) : (
          <Nav.Root aria-label="Notes">
            {results.map((note) => (
              <Nav.Item
                key={note.id}
                render={<Link to="/library/notes/$noteId" params={{ noteId: note.id }} />}
              >
                <span className="truncate">{getNoteName(note)}</span>
              </Nav.Item>
            ))}
          </Nav.Root>
        )}
      </div>
    </Page>
  );
}

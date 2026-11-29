import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

export function NoteList() {
  const list = useStore(notes) ?? [];
  const sorted = list.toSorted((a, b) => compare(getNoteName(a), getNoteName(b)));

  return (
    <div className="flex flex-col gap-px pt-4">
      {sorted.map((note) => (
        <Nav.Item
          key={note.id}
          render={<Link to="/library/notes/$noteId" params={{ noteId: note.id }} />}
        >
          <span className="truncate">{getNoteName(note)}</span>
        </Nav.Item>
      ))}
    </div>
  );
}

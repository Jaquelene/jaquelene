import { Button } from "@jaquelene/ui/button";
import { EmptyState } from "#renderer/empty-state.tsx";
import { useOpenNewNote } from "#renderer/notes/use-open-new-note.ts";

export function NoNotes() {
  const openNewNote = useOpenNewNote();

  return (
    <EmptyState
      title="No notes yet"
      description="Write down characters, places, rules or anything else"
    >
      <Button onClick={openNewNote}>New note</Button>
    </EmptyState>
  );
}

import { Button } from "@jaquelene/ui/button";
import { useOpenNewNote } from "#renderer/notes/use-open-new-note.ts";

export function NoNotes() {
  const openNewNote = useOpenNewNote();

  return (
    <div className="grid h-full place-content-center justify-items-center gap-4">
      <div className="grid justify-items-center gap-0.5">
        <h2 className="font-medium">No notes yet</h2>
        <p className="text-muted">Write down characters, places, rules or anything else</p>
      </div>
      <Button onClick={openNewNote}>New note</Button>
    </div>
  );
}

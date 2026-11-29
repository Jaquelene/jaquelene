import { Button } from "@jaquelene/ui/button";
import { useCreateNote } from "#renderer/notes/use-create-note.ts";

export function NoNotes() {
  const createNote = useCreateNote();

  return (
    <div className="grid h-full place-content-center justify-items-center gap-4">
      <div className="grid justify-items-center gap-0.5">
        <h2 className="font-medium">No notes yet</h2>
        <p className="text-muted">Write down characters, places, rules or anything else</p>
      </div>
      <Button onClick={createNote}>New note</Button>
    </div>
  );
}

import { Button } from "@jaquelene/ui/button";
import { CenteredPrompt } from "#renderer/centered-prompt.tsx";
import { useOpenNewNote } from "#renderer/notes/use-open-new-note.ts";

export function NoNotes() {
  const openNewNote = useOpenNewNote();

  return (
    <CenteredPrompt
      title="No notes yet"
      description="Write down characters, places, rules or anything else"
    >
      <Button onClick={openNewNote}>New note</Button>
    </CenteredPrompt>
  );
}

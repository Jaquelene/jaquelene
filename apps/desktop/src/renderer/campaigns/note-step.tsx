import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions } from "#renderer/campaigns/note-options.tsx";
import { CenteredPrompt } from "#renderer/centered-prompt.tsx";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { createNote } from "#renderer/notes/notes.ts";

interface Props {
  question: string;
  description: string;
  selected: NoteSummary | undefined;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (noteId: string | null) => void;
}

export function NoteStep({ question, description, selected, notes, usedIds, onSelect }: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);

  function edit(noteId: string) {
    return openNoteDialog(noteId, () => mainControl.current);
  }

  async function create() {
    const { id, saved } = createNote("");
    if (!(await saved)) return;
    onSelect(id);
    await edit(id);
  }

  function choose(noteId: string) {
    setIsChoosing(false);
    onSelect(noteId);
  }

  function clear() {
    flushSync(() => onSelect(null));
    mainControl.current?.focus();
  }

  return (
    <>
      <Item.Group className="h-66">
        <CenteredPrompt
          title={question}
          description={
            selected ? (
              <span className="line-clamp-2 wrap-anywhere text-foreground">
                {getNoteName(selected)}
              </span>
            ) : (
              description
            )
          }
        >
          {selected ? (
            <Item.Control key="selected">
              <Button ref={mainControl} onClick={() => void edit(selected.id)}>
                Edit
              </Button>
              <Button onClick={clear}>Clear</Button>
            </Item.Control>
          ) : (
            <Item.Control key="empty">
              <Button ref={mainControl} onClick={() => void create()}>
                New
              </Button>
              <Button
                ref={chooseButton}
                disabled={notes.length === 0}
                onClick={() => setIsChoosing(true)}
              >
                Choose
              </Button>
            </Item.Control>
          )}
        </CenteredPrompt>
      </Item.Group>
      <Dialog.Root open={isChoosing} onOpenChange={setIsChoosing}>
        <Dialog.Content
          aria-label={question}
          className="w-160"
          finalFocus={() => chooseButton.current ?? mainControl.current}
        >
          <NoteOptions notes={notes} usedIds={usedIds} onSelect={choose} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

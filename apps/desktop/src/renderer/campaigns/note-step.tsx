import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions } from "#renderer/campaigns/note-options.tsx";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { draftNote } from "#renderer/notes/notes.ts";

interface Props {
  label: string;
  description: string;
  selected: NoteSummary | undefined;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (noteId: string | null) => void;
}

export function NoteStep({ label, description, selected, notes, usedIds, onSelect }: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);

  function edit(noteId: string) {
    return openNoteDialog(noteId, () => mainControl.current);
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
      <div className={`truncate ${selected ? "" : "text-muted"}`}>
        {selected ? getNoteName(selected) : description}
      </div>
      {selected ? (
        <Item.Control key="selected">
          <Button ref={mainControl} onClick={() => void edit(selected.id)}>
            Edit
          </Button>
          <Button onClick={clear}>Clear</Button>
        </Item.Control>
      ) : (
        <Item.Control key="empty">
          <Button ref={mainControl} onClick={() => void edit(draftNote(onSelect))}>
            New
          </Button>
          {notes.length > 0 && (
            <Button ref={chooseButton} onClick={() => setIsChoosing(true)}>
              Choose
            </Button>
          )}
        </Item.Control>
      )}
      <Dialog.Root open={isChoosing} onOpenChange={setIsChoosing}>
        <Dialog.Content
          aria-label={label}
          className="w-160"
          finalFocus={() => chooseButton.current ?? mainControl.current}
        >
          <NoteOptions notes={notes} usedIds={usedIds} onSelect={choose} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

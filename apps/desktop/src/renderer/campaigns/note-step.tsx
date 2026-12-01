import { Markdown } from "@jaquelene/markdown";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions } from "#renderer/campaigns/note-options.tsx";
import { EmptyState } from "#renderer/empty-state.tsx";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { renderNoteLink } from "#renderer/notes/note-link.tsx";
import { createNote } from "#renderer/notes/notes.ts";
import { useNoteText } from "#renderer/notes/use-note-text.ts";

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
  const text = useNoteText(selected?.id);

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
      <Item.Group className="flex h-66 flex-col">
        {selected ? (
          <>
            <Item.Root>
              <div className="truncate">{getNoteName(selected)}</div>
              <Item.Control>
                <Button ref={mainControl} onClick={() => void edit(selected.id)}>
                  Edit
                </Button>
                <Button onClick={clear}>Clear</Button>
              </Item.Control>
            </Item.Root>
            <ScrollArea key={selected.id} className="flex-1" contentClassName="py-4">
              {text?.trim() === "" ? (
                <p className="text-muted">Nothing written yet</p>
              ) : (
                <Markdown
                  className="chat-text select-text"
                  text={text ?? ""}
                  renderLink={renderNoteLink}
                />
              )}
            </ScrollArea>
          </>
        ) : (
          <EmptyState title={question} description={description}>
            <Item.Control>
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
          </EmptyState>
        )}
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

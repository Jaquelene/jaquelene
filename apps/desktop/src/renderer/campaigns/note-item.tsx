import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef, useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions } from "#renderer/campaigns/note-options.tsx";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { createNote } from "#renderer/notes/notes.ts";

interface Props {
  label: string;
  description: string;
  selected: NoteSummary | undefined;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (noteId: string | null) => void;
}

export function NoteItem({ label, description, selected, notes, usedIds, onSelect }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const value = selected ? getNoteName(selected) : "None";

  function edit(noteId: string) {
    return openNoteDialog(noteId, () => editButton.current);
  }

  async function create(name: string) {
    const { id, saved } = createNote(name);
    if (!(await saved)) return;
    onSelect(id);
    await edit(id);
  }

  return (
    <Item.Root>
      <Item.Content>
        <div>{label}</div>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control className="min-w-0 shrink">
        {selected && (
          <TooltipButton
            ref={editButton}
            label={`Edit ${value}`}
            onClick={() => void edit(selected.id)}
          >
            <HugeiconsIcon icon={PencilEdit02Icon} />
          </TooltipButton>
        )}
        {notes.length === 0 ? (
          <Button aria-label={`New note for ${label}`} onClick={() => void create("")}>
            <HugeiconsIcon icon={Add01Icon} />
            New note
          </Button>
        ) : (
          <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
            <Dialog.Trigger
              render={<Button className="max-w-60 min-w-0" />}
              aria-label={`${label}: ${value}`}
            >
              <span className="truncate">{value}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} className="shrink-0 text-muted" />
            </Dialog.Trigger>
            <Dialog.Content aria-label={label} className="w-160">
              <NoteOptions
                placeholder={`Choose a note for ${label.toLowerCase()}…`}
                notes={notes}
                usedIds={usedIds}
                canClear={selected !== undefined}
                onSelect={onSelect}
                onCreate={(name) => void create(name)}
                onClose={() => setIsOpen(false)}
              />
            </Dialog.Content>
          </Dialog.Root>
        )}
      </Item.Control>
    </Item.Root>
  );
}

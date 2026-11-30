import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteExcerpt } from "#renderer/campaigns/note-excerpt.tsx";
import { NoteOptions, type NoteOptionsProps } from "#renderer/campaigns/note-options.tsx";

interface Props extends NoteOptionsProps {
  label: string;
  description: string;
  selected: NoteSummary | undefined;
}

export function NoteSlot({ label, description, selected, ...options }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="interactive relative grid grid-cols-1 gap-0.5 px-4 py-3 -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent">
      <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Trigger className="grid grid-cols-1 gap-0.5 text-left outline-none after:absolute after:inset-0">
          <span className="flex items-center justify-between font-medium">
            {label}
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 text-muted" />
          </span>
          {selected && <span className="truncate">{getNoteName(selected)}</span>}
        </Dialog.Trigger>
        <Dialog.Content aria-label={label} className="w-160">
          <NoteOptions
            {...options}
            placeholder={`Choose a note for ${label.toLowerCase()}…`}
            canClear={selected !== undefined}
            onClose={() => setIsOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Root>
      {selected ? (
        <NoteExcerpt key={selected.id} noteId={selected.id} />
      ) : (
        <p className="text-muted">{description}</p>
      )}
    </div>
  );
}

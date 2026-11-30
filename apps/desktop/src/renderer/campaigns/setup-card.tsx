import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type ReactNode, useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions, type NoteOptionsProps } from "#renderer/campaigns/note-options.tsx";

interface Props extends NoteOptionsProps {
  label: string;
  description: string;
  selected: NoteSummary | undefined;
  children?: ReactNode;
}

export function SetupCard({ label, description, selected, children, ...options }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="surface-raised interactive relative grid grid-cols-1 gap-0.5 rounded-xl px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-accent">
      <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
        <Dialog.Trigger className="grid grid-cols-1 gap-0.5 text-left outline-none after:absolute after:inset-0">
          <span className="flex items-center justify-between text-muted">
            {label}
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" />
          </span>
          {selected && <span className="truncate font-medium">{getNoteName(selected)}</span>}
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
      {selected ? children : <p className="text-muted">{description}</p>}
    </div>
  );
}

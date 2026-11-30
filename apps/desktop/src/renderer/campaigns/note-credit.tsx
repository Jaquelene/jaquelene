import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions, type NoteOptionsProps } from "#renderer/campaigns/note-options.tsx";

interface Props extends NoteOptionsProps {
  label: string;
  selected: NoteSummary | undefined;
}

export function NoteCredit({ label, selected, ...options }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger
        render={
          <Button variant="ghost" className="h-auto max-w-60 min-w-32 flex-col gap-0.5 px-3 py-2" />
        }
      >
        <span className="text-muted">{label}</span>
        <span className="max-w-full truncate">{selected ? getNoteName(selected) : "Choose"}</span>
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
  );
}

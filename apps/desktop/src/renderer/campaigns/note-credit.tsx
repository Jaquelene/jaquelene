import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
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
        render={<Button variant="ghost" className="h-auto min-w-0 flex-col gap-0.5 p-2" />}
      >
        <span className="text-muted">{label}</span>
        <span className="relative max-w-full px-5">
          <span className="block truncate">{selected ? getNoteName(selected) : "None"}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="absolute top-0.5 right-0 text-muted" />
        </span>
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

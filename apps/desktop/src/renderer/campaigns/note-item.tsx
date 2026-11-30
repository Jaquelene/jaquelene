import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { NoteOptions, type NoteOptionsProps } from "#renderer/campaigns/note-options.tsx";

interface Props extends NoteOptionsProps {
  label: string;
  description: string;
  selected: NoteSummary | undefined;
}

export function NoteItem({ label, description, selected, ...options }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const value = selected ? getNoteName(selected) : "None";

  return (
    <Item.Root>
      <Item.Content>
        <div>{label}</div>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control>
        <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Trigger
            render={<Button className="max-w-60" />}
            aria-label={`${label}: ${value}`}
          >
            <span className="truncate">{value}</span>
            <HugeiconsIcon icon={ArrowDown01Icon} className="shrink-0 text-muted" />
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
      </Item.Control>
    </Item.Root>
  );
}

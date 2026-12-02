import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getEntryName, type EntrySummary } from "#bridge/entries.ts";
import { EntryOptions } from "#renderer/campaigns/entry-options.tsx";
import { openEntryDialog } from "#renderer/entries/entry-dialog-state.ts";
import { createDraftEntry } from "#renderer/entries/entries.ts";

interface Props {
  label: string;
  selected: EntrySummary | undefined;
  entries: readonly EntrySummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (entryId: string | null) => void;
}

export function EntryStep({ label, selected, entries, usedIds, onSelect }: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);

  function edit(entryId: string) {
    void openEntryDialog(entryId, () => mainControl.current);
  }

  function choose(entryId: string) {
    setIsChoosing(false);
    onSelect(entryId);
  }

  function clear() {
    flushSync(() => onSelect(null));
    mainControl.current?.focus();
  }

  return (
    <>
      {selected ? (
        <Item.Control key="selected" className="min-w-0 shrink">
          <Button
            ref={mainControl}
            variant="ghost"
            className="max-w-60 min-w-0"
            aria-label={`Edit ${getEntryName(selected)}`}
            onClick={() => edit(selected.id)}
          >
            <span className="truncate">{getEntryName(selected)}</span>
          </Button>
          <TooltipButton label="Clear" onClick={clear}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </TooltipButton>
        </Item.Control>
      ) : (
        <Item.Control key="empty">
          <Button ref={mainControl} onClick={() => edit(createDraftEntry(onSelect))}>
            New
          </Button>
          {entries.length > 0 && (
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
          <EntryOptions entries={entries} usedIds={usedIds} onSelect={choose} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

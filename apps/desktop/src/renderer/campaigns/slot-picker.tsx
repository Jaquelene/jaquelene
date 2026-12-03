import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { FinalFocus } from "#renderer/final-focus.ts";

interface Selected {
  id: string;
  name: string;
}

interface Props {
  label: string;
  selected: Selected | undefined;
  hasOptions: boolean;
  renderOptions: (choose: (id: string) => void) => ReactNode;
  onEdit: (id: string, returnFocus: FinalFocus) => void;
  onNew: (returnFocus: FinalFocus) => void;
  onSelect: (id: string | null) => void;
}

export function SlotPicker({
  label,
  selected,
  hasOptions,
  renderOptions,
  onEdit,
  onNew,
  onSelect,
}: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const returnFocus = () => mainControl.current;

  function choose(id: string) {
    setIsChoosing(false);
    onSelect(id);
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
            aria-label={`Edit ${selected.name}`}
            onClick={() => onEdit(selected.id, returnFocus)}
          >
            <span className="truncate">{selected.name}</span>
          </Button>
          <TooltipButton label="Clear" onClick={clear}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </TooltipButton>
        </Item.Control>
      ) : (
        <Item.Control key="empty">
          <Button ref={mainControl} onClick={() => onNew(returnFocus)}>
            New
          </Button>
          {hasOptions && (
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
          {renderOptions(choose)}
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

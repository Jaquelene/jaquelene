import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  type DocumentSummary,
  getDocumentName,
  type LibraryDocumentSummary,
} from "#bridge/documents.ts";
import { DocumentOptions } from "#renderer/campaigns/document-options.tsx";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { createDraftDocument, librarySource } from "#renderer/documents/documents.ts";

interface Props {
  label: string;
  selected: DocumentSummary | undefined;
  documents: readonly LibraryDocumentSummary[];
  usedIds?: ReadonlySet<string | null>;
  onSelect: (documentId: string | null) => void;
}

export function DocumentPicker({
  label,
  selected,
  documents,
  usedIds = new Set(),
  onSelect,
}: Props) {
  const [isChoosing, setIsChoosing] = useState(false);
  const mainControl = useRef<HTMLButtonElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const finalFocus = () => mainControl.current;
  const selectedName = selected && getDocumentName(selected);

  function choose(documentId: string) {
    setIsChoosing(false);
    onSelect(documentId);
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
            aria-label={`Edit ${selectedName}`}
            onClick={() => void openDocumentDialog(librarySource, selected.id, finalFocus)}
          >
            <span className="truncate">{selectedName}</span>
          </Button>
          <TooltipButton label="Clear" onClick={clear}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </TooltipButton>
        </Item.Control>
      ) : (
        <Item.Control key="empty">
          <Button
            ref={mainControl}
            onClick={() =>
              void openDocumentDialog(librarySource, createDraftDocument(onSelect), finalFocus)
            }
          >
            New
          </Button>
          {documents.length > 0 && (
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
          <DocumentOptions documents={documents} usedIds={usedIds} onSelect={choose} />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}

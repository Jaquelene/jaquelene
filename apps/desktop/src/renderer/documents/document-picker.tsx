import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { type DocumentSummary, getDocumentName, type ListedDocument } from "#bridge/documents.ts";
import { DocumentOptions } from "#renderer/documents/document-options.tsx";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";

interface Props {
  label: string;
  selected: DocumentSummary | undefined;
  documents: readonly ListedDocument[];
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
  const navigate = useNavigate();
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
            onClick={() => void navigate(fileLink(selected.id))}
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
            onClick={() => void navigate(fileLink(createDraftDocument(null, onSelect)))}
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

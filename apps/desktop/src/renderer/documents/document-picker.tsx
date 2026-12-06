import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { type DocumentSummary, getDocumentName } from "#bridge/documents.ts";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { filePicker } from "#renderer/files/file-picker.tsx";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

interface Props {
  label: string;
  selected: DocumentSummary | undefined;
  onSelect: (documentId: string | null) => void;
}

export function DocumentPicker({ label, selected, onSelect }: Props) {
  const mainControl = useRef<HTMLButtonElement>(null);
  const openFile = useOpenFile();
  const selectedName = selected && getDocumentName(selected);

  function choose() {
    filePicker.openWithPayload({
      kind: "document",
      title: `Choose the ${label.toLowerCase()}`,
      action: "Choose",
      onPick: ({ id }) => onSelect(id),
    });
  }

  function clear() {
    flushSync(() => onSelect(null));
    mainControl.current?.focus();
  }

  return selected ? (
    <Item.Control key="selected" className="min-w-0 shrink">
      <Button
        ref={mainControl}
        variant="ghost"
        className="max-w-60 min-w-0"
        aria-label={`Edit ${selectedName}`}
        onClick={() => openFile(selected.id)}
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
        onClick={() => openFile(createDraftDocument(null, ({ id }) => onSelect(id)))}
      >
        New
      </Button>
      <Button onClick={choose}>Choose</Button>
    </Item.Control>
  );
}

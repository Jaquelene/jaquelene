import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { type DocumentSummary, getDocumentName } from "#bridge/documents.ts";
import { filePicker } from "#renderer/files/file-picker.tsx";

interface Props {
  label: string;
  selected: DocumentSummary | undefined;
  onSelect: (documentId: string | null) => void;
}

export function DocumentPicker({ label, selected, onSelect }: Props) {
  const noun = label.toLowerCase();

  function choose() {
    filePicker.openWithPayload({
      kind: "document",
      title: `Choose the ${noun}`,
      action: "Choose",
      selectedId: selected?.id,
      onPick: ({ id }) => onSelect(id),
      onRemove: selected && (() => onSelect(null)),
    });
  }

  if (!selected) {
    return (
      <Item.Control>
        <Button onClick={choose}>Choose…</Button>
      </Item.Control>
    );
  }

  const selectedName = getDocumentName(selected);
  return (
    <Item.Control className="min-w-0 shrink">
      <Button
        variant="ghost"
        className="max-w-60 min-w-0"
        aria-label={`${selectedName}, change the ${noun}`}
        onClick={choose}
      >
        <span className="truncate">{selectedName}</span>
      </Button>
    </Item.Control>
  );
}

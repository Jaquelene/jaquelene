import {
  type DocumentSummary,
  getDocumentName,
  type LibraryDocumentSummary,
} from "#bridge/documents.ts";
import { DocumentOptions } from "#renderer/campaigns/document-options.tsx";
import { SlotPicker } from "#renderer/campaigns/slot-picker.tsx";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { createDraftDocument, librarySource } from "#renderer/documents/documents.ts";

interface Props {
  label: string;
  selected: DocumentSummary | undefined;
  documents: readonly LibraryDocumentSummary[];
  usedIds: ReadonlySet<string | null>;
  onSelect: (documentId: string | null) => void;
}

export function DocumentStep({ label, selected, documents, usedIds, onSelect }: Props) {
  return (
    <SlotPicker
      label={label}
      selected={selected && { id: selected.id, name: getDocumentName(selected) }}
      hasOptions={documents.length > 0}
      renderOptions={(choose) => (
        <DocumentOptions documents={documents} usedIds={usedIds} onSelect={choose} />
      )}
      onEdit={(documentId, returnFocus) =>
        void openDocumentDialog(librarySource, documentId, returnFocus)
      }
      onNew={(returnFocus) =>
        void openDocumentDialog(librarySource, createDraftDocument(onSelect), returnFocus)
      }
      onSelect={onSelect}
    />
  );
}

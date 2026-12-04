import { defaultDocumentName, getDocumentName } from "#bridge/documents.ts";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function DocumentTitle() {
  const document = useDocumentSummary(useOpenDocumentId());
  if (!document) return defaultDocumentName;
  return (
    <ItemTitle
      id={document.id}
      name={getDocumentName(document)}
      deletePrompt={deleteDocumentsPrompt}
    />
  );
}

import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { defaultDocumentName, getDocumentName } from "#bridge/documents.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStore } from "#renderer/store.ts";

export function DocumentTitle() {
  const openId = useOpenDocumentId();
  const document = useStore(documents)?.find(({ id }) => id === openId);
  if (!document) return defaultDocumentName;
  return (
    <ItemTitle
      id={document.id}
      name={getDocumentName(document)}
      deletePrompt={deleteDocumentsPrompt}
    />
  );
}

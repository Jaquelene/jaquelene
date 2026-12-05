import { defaultDocumentName, getDocumentName } from "#bridge/documents.ts";
import { documentCommands } from "#renderer/documents/document-commands.ts";
import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function DocumentTitle() {
  const document = useDocumentSummary(useOpenDocumentId());
  if (!document) return defaultDocumentName;
  const name = getDocumentName(document);
  return <ItemTitle item={{ id: document.id, name }} name={name} commands={documentCommands} />;
}

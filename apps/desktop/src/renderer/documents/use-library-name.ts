import { getDocumentName } from "#bridge/documents.ts";
import { documents, librarySource, type OpenDocument } from "#renderer/documents/documents.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useLibraryName(openDocument: OpenDocument) {
  const { id } = openDocument.get();
  const name = useStoreSelection(documents, (summaries) => {
    const summary = summaries?.find((candidate) => candidate.id === id);
    return summary && getDocumentName(summary);
  });
  return openDocument.source === librarySource ? name : undefined;
}

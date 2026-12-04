import { documents, type OpenDocument } from "#renderer/documents/documents.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useIsInLibrary(openDocument: OpenDocument) {
  const { id } = openDocument.get();
  return useStoreSelection(
    documents,
    (summaries) => summaries?.some((summary) => summary.id === id) ?? false,
  );
}

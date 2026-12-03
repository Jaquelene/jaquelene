import { documents, librarySource, type OpenDocument } from "#renderer/documents/documents.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useIsInLibrary(openDocument: OpenDocument) {
  const { id } = openDocument.get();
  const isSaved = useStoreSelection(
    documents,
    (summaries) => summaries?.some((summary) => summary.id === id) ?? false,
  );
  return isSaved && openDocument.source === librarySource;
}

import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { useOpenFileId } from "#renderer/files/use-open-file.ts";

export function useOpenDocumentId() {
  return useDocumentSummary(useOpenFileId())?.id;
}

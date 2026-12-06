import { createDraftDocument } from "#renderer/documents/documents.ts";
import { useOpenFolderId } from "#renderer/files/folders.ts";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

export function useOpenNewDocument() {
  const openFile = useOpenFile();
  const folderId = useOpenFolderId();

  return () => openFile(createDraftDocument(folderId));
}

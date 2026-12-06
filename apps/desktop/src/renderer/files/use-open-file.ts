import { useParams } from "@tanstack/react-router";
import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { useOpenFolderId } from "#renderer/files/folders.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useOpenFileId() {
  return useParams({ strict: false, select: ({ fileId }) => fileId });
}

export function useOpenImage() {
  const openId = useOpenFileId();
  return useStoreSelection(imageFiles, (list) => list?.find(({ id }) => id === openId));
}

export function useOpenFile() {
  const document = useDocumentSummary(useOpenFileId());
  const image = useOpenImage();
  if (document) return { kind: "document" as const, ...document };
  return image && { kind: "image" as const, ...image };
}

export function useCurrentFolderId() {
  const openFolderId = useOpenFolderId();
  const openFile = useOpenFile();
  return openFile ? openFile.folderId : openFolderId;
}

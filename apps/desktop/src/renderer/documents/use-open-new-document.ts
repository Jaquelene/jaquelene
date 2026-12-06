import { useNavigate } from "@tanstack/react-router";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { useOpenFolderId } from "#renderer/files/folders.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";

export function useOpenNewDocument() {
  const navigate = useNavigate();
  const folderId = useOpenFolderId();

  return () => navigate(fileLink(createDraftDocument(folderId)));
}

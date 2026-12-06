import { useNavigate } from "@tanstack/react-router";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { fileLink } from "#renderer/files/files.ts";
import { useCurrentFolderId } from "#renderer/files/use-open-file.ts";

export function useOpenNewDocument() {
  const navigate = useNavigate();
  const folderId = useCurrentFolderId();

  return () => navigate(fileLink(createDraftDocument(folderId)));
}

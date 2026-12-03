import { useNavigate } from "@tanstack/react-router";
import { createDraftDocument, documentLink } from "#renderer/documents/documents.ts";

export function useOpenNewDocument() {
  const navigate = useNavigate();

  return () => navigate(documentLink(createDraftDocument()));
}

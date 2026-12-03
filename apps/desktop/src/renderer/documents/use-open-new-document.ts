import { useNavigate } from "@tanstack/react-router";
import { createDraftDocument } from "#renderer/documents/documents.ts";

export function useOpenNewDocument() {
  const navigate = useNavigate();

  return () =>
    navigate({
      to: "/library/documents/$documentId",
      params: { documentId: createDraftDocument() },
    });
}

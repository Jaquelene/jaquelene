import { useParams } from "@tanstack/react-router";

export function useOpenDocumentId() {
  return useParams({ strict: false, select: ({ documentId }) => documentId });
}

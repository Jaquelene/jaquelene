import { useParams } from "@tanstack/react-router";

export function useOpenNoteId() {
  return useParams({ strict: false, select: ({ noteId }) => noteId });
}

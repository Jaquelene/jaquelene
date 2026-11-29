import { useParams } from "@tanstack/react-router";

export function useOpenNoteId() {
  return useParams({ from: "/library/notes/$noteId", shouldThrow: false })?.noteId;
}

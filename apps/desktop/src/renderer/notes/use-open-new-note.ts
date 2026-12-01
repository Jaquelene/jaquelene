import { useNavigate } from "@tanstack/react-router";
import { createDraftNote } from "#renderer/notes/notes.ts";

export function useOpenNewNote() {
  const navigate = useNavigate();

  return () => navigate({ to: "/library/notes/$noteId", params: { noteId: createDraftNote() } });
}

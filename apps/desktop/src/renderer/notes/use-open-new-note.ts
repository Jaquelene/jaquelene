import { useNavigate } from "@tanstack/react-router";
import { draftNote } from "#renderer/notes/notes.ts";

export function useOpenNewNote() {
  const navigate = useNavigate();

  return () => navigate({ to: "/library/notes/$noteId", params: { noteId: draftNote() } });
}

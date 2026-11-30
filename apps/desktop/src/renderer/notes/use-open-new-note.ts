import { useNavigate } from "@tanstack/react-router";
import { createNote } from "#renderer/notes/notes.ts";

export function useOpenNewNote() {
  const navigate = useNavigate();

  return async () => {
    const { id, saved } = createNote("");
    if (await saved) await navigate({ to: "/library/notes/$noteId", params: { noteId: id } });
  };
}

import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";

export function useCreateNote() {
  const navigate = useNavigate();

  return async () => {
    try {
      const noteId = await callBackend((backend) => backend.CreateNote());
      await navigate({ to: "/library/notes/$noteId", params: { noteId } });
    } catch {
      toasts.add({ title: "Couldn’t create a note" });
    }
  };
}

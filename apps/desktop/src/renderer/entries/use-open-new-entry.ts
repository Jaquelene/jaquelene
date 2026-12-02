import { useNavigate } from "@tanstack/react-router";
import { createDraftEntry } from "#renderer/entries/entries.ts";

export function useOpenNewEntry() {
  const navigate = useNavigate();

  return () =>
    navigate({ to: "/library/entries/$entryId", params: { entryId: createDraftEntry() } });
}

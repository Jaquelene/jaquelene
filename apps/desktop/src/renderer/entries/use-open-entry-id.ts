import { useParams } from "@tanstack/react-router";

export function useOpenEntryId() {
  return useParams({ strict: false, select: ({ entryId }) => entryId });
}

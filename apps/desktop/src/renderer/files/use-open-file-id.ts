import { useParams } from "@tanstack/react-router";

export function useOpenFileId() {
  return useParams({ strict: false, select: ({ fileId }) => fileId });
}

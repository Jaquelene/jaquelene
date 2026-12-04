import { useEffect } from "react";
import { watchBackend } from "#renderer/backend/client.ts";
import { announceDocumentChange } from "#renderer/documents/documents.ts";

export function useAppliedChanges() {
  useEffect(
    () => watchBackend((backend) => backend.WatchAppliedChanges(), announceDocumentChange),
    [],
  );
}

import { useNavigate } from "@tanstack/react-router";
import type { NamedAsset } from "#bridge/assets.ts";
import type { Filter } from "#bridge/file-query.ts";
import { importImages } from "#renderer/assets/assets.ts";
import { generateDialog } from "#renderer/assets/generate-dialog.tsx";
import type { Reveal } from "#renderer/assets/image-grid.tsx";
import { createStore } from "#renderer/store.ts";

export const filesSearch = createStore("");
export const filesFilter = createStore<Filter>([]);
export const fileReveal = createStore<Reveal | undefined>(undefined);

export function showAllFiles() {
  filesSearch.set("");
  filesFilter.set([]);
}

export function useRevealFiles() {
  const navigate = useNavigate();

  return (added: readonly NamedAsset[]) => {
    const last = added.at(-1);
    if (!last) return;
    showAllFiles();
    fileReveal.set({ assetId: last.id });
    void navigate({ to: "/files", replace: true });
  };
}

export function useGenerateFiles() {
  const revealFiles = useRevealFiles();
  return () =>
    generateDialog.openWithPayload({ keepLabel: "Keep", onKeep: (image) => revealFiles([image]) });
}

export function useImportFiles() {
  const revealFiles = useRevealFiles();
  return () => void importImages().then(revealFiles);
}

import { useNavigate } from "@tanstack/react-router";
import type { Filter } from "#bridge/file-query.ts";
import { type NamedFile } from "#bridge/files.ts";
import type { Reveal } from "#renderer/images/image-grid.tsx";
import { importImages } from "#renderer/images/images.ts";
import { createStore } from "#renderer/store.ts";

export const filesFilter = createStore<Filter>([]);
export const fileReveal = createStore<Reveal | undefined>(undefined);

export function showAllFiles() {
  filesFilter.set([]);
}

export function useRevealFiles() {
  const navigate = useNavigate();

  return (added: readonly NamedFile[]) => {
    const last = added.at(-1);
    if (!last) return;
    showAllFiles();
    fileReveal.set({ imageId: last.id });
    void navigate({ to: "/files", replace: true });
  };
}

export function useImportFiles() {
  const revealFiles = useRevealFiles();
  return () => void importImages().then(revealFiles);
}

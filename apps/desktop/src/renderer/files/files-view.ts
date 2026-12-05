import { useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import type { Filter } from "#bridge/file-query.ts";
import { folderLink } from "#renderer/files/folders.ts";
import { importImages } from "#renderer/images/images.ts";
import type { Reveal } from "#renderer/items/tile-grid.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { createStore } from "#renderer/store.ts";

export const filesFilter = createStore<Filter>([]);
export const fileReveal = createStore<Reveal | undefined>(undefined);
export const filesLayout = createPreference(
  "files.layout",
  Schema.Literals(["grid", "list"]),
  "grid",
);

export function showAllFiles() {
  filesFilter.set([]);
}

export function useRevealFiles(folderId: string | null) {
  const navigate = useNavigate();

  return (added: readonly { id: string }[]) => {
    const last = added.at(-1);
    if (!last) return;
    showAllFiles();
    fileReveal.set({ itemId: last.id });
    void navigate({ ...folderLink(folderId), replace: true });
  };
}

export function useImportFiles(folderId: string | null) {
  const revealFiles = useRevealFiles(folderId);
  return () => void importImages(folderId).then(revealFiles);
}

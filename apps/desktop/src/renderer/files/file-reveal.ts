import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { NamedAsset } from "#bridge/assets.ts";
import { importImages } from "#renderer/assets/assets.ts";
import type { Reveal } from "#renderer/assets/image-grid.tsx";
import { createStore, useStore } from "#renderer/store.ts";

const fileReveal = createStore<Reveal | undefined>(undefined);

export function useRevealFiles() {
  const navigate = useNavigate();

  return (added: readonly NamedAsset[]) => {
    const last = added.at(-1);
    if (!last) return;
    fileReveal.set({ assetId: last.id });
    void navigate({ to: "/files", replace: true });
  };
}

export function useImportFiles() {
  const revealFiles = useRevealFiles();
  return () => void importImages().then(revealFiles);
}

export function useFileReveal(beforeReveal: () => void) {
  const reveal = useStore(fileReveal);
  const [handledReveal, setHandledReveal] = useState(reveal);

  if (reveal !== handledReveal) {
    setHandledReveal(reveal);
    beforeReveal();
  }

  useEffect(() => () => fileReveal.set(undefined), []);

  return reveal;
}

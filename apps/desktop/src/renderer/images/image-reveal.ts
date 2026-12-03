import { useEffect, useState } from "react";
import type { NamedAsset } from "#bridge/assets.ts";
import type { Reveal } from "#renderer/assets/image-grid.tsx";
import { router } from "#renderer/router.ts";
import { createStore, useStore } from "#renderer/store.ts";

const imageReveal = createStore<Reveal | undefined>(undefined);

export function revealImages(added: readonly NamedAsset[]) {
  const last = added.at(-1);
  if (!last) return;
  imageReveal.set({ assetId: last.id });
  void router.navigate({ to: "/images", search: {}, replace: true });
}

export function useImageReveal(beforeReveal: () => void) {
  const reveal = useStore(imageReveal);
  const [handledReveal, setHandledReveal] = useState(reveal);

  if (reveal !== handledReveal) {
    setHandledReveal(reveal);
    beforeReveal();
  }

  useEffect(() => () => imageReveal.set(undefined), []);

  return reveal;
}

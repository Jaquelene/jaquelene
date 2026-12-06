import { useMemo } from "react";
import { keepCapable } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

export function useImageProviders() {
  const all = useStore(providers);
  return useMemo(
    () =>
      keepCapable(all ?? [], "imageGeneration").filter(
        ({ models }) => models._tag !== "Ready" || models.models.length > 0,
      ),
    [all],
  );
}

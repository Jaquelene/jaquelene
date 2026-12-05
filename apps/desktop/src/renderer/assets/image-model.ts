import { useMemo } from "react";
import { imageModel } from "#bridge/assets.ts";
import { keepCapable } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

export const imageModelStore = settingStore(imageModel);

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

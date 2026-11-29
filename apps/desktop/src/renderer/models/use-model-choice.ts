import { useState } from "react";
import type { Model } from "#bridge/models.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

const modelsState = createLiveValue((backend) => backend.WatchModels());
const lastModelId = createPreference<string>("chat.model", "");

export function useModelChoice(chatModelId?: string) {
  const state = useStore(modelsState);
  const [lastId, setLastId] = usePreference(lastModelId);
  const [pickedId, setPickedId] = useState<string>();
  const id = pickedId ?? chatModelId ?? lastId;

  return {
    state,
    model: state?._tag === "Ready" ? state.models.find((model) => model.id === id) : undefined,
    choose: (model: Model) => {
      setPickedId(model.id);
      setLastId(model.id);
    },
  };
}

import { Schema } from "effect";
import { useState } from "react";
import { type Model, ModelChoice, type Provider } from "#bridge/providers.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

export interface ModelOption {
  provider: Provider;
  model: Model;
  choice: ModelChoice;
}

const lastChoice = createPreference("chat.modelChoice", Schema.NullOr(ModelChoice), null);

export function createOption(
  provider: Provider,
  model: Model,
  effort: ModelChoice["effort"],
): ModelOption {
  return {
    provider,
    model,
    choice: {
      provider: provider.id,
      model: model.id,
      effort: effort && model.efforts.includes(effort) ? effort : null,
    },
  };
}

export function findOption(list: readonly Provider[], choice: ModelChoice) {
  const provider = list.find(({ id }) => id === choice.provider);
  if (provider?.models._tag !== "Ready") return undefined;
  const model = provider.models.models.find(({ id }) => id === choice.model);
  return model && createOption(provider, model, choice.effort);
}

export function isSameModel(a: ModelChoice, b: ModelChoice) {
  return a.provider === b.provider && a.model === b.model;
}

export type ModelSelection = ReturnType<typeof useModelSelection>;

export function useModelSelection(chatChoice: ModelChoice | null = null) {
  const list = useStore(providers) ?? [];
  const [last, setLast] = usePreference(lastChoice);
  const [picked, setPicked] = useState<ModelChoice>();
  const wanted = picked ?? chatChoice ?? last;

  return {
    providers: list,
    selected: wanted ? findOption(list, wanted) : undefined,
    choose: (choice: ModelChoice) => {
      setPicked(choice);
      setLast(choice);
    },
  };
}

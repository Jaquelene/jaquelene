import { Schema } from "effect";
import { useMemo, useState } from "react";
import {
  byChatKind,
  canUse,
  type ChatKind,
  defaultTurnedOffProviders,
  modelRules,
} from "#bridge/chats.ts";
import { type Capability, type Model, ModelChoice, type Provider } from "#bridge/providers.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { providers } from "#renderer/providers/providers.ts";
import { turnedOffProviders } from "#renderer/providers/turned-off-providers.ts";
import { useStore } from "#renderer/store.ts";

export interface ModelOption {
  provider: Provider;
  model: Model;
  choice: ModelChoice;
}

const lastChoices = byChatKind((kind) =>
  createPreference(`${kind}.modelChoice`, Schema.NullOr(ModelChoice), null),
);

function keepCapable(list: readonly Provider[], need: Capability | null): readonly Provider[] {
  if (!need) return list;
  return list.map((provider) =>
    provider.models._tag === "Ready"
      ? {
          ...provider,
          models: {
            ...provider.models,
            models: provider.models.models.filter(({ capabilities }) =>
              capabilities.includes(need),
            ),
          },
        }
      : provider,
  );
}

export function useAllowedProviders(kind: ChatKind) {
  const all = useStore(providers);
  const turnedOff = useStore(turnedOffProviders) ?? defaultTurnedOffProviders;
  return useMemo(
    () => (all ?? []).filter(({ id }) => canUse(kind, id, turnedOff)),
    [all, kind, turnedOff],
  );
}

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

export function useModelSelection(kind: ChatKind, chatChoice: ModelChoice | null = null) {
  const allowed = useAllowedProviders(kind);
  const list = useMemo(() => keepCapable(allowed, modelRules[kind].need), [allowed, kind]);
  const [last, setLast] = usePreference(lastChoices[kind]);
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

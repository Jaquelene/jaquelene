import { Schema } from "effect";
import { type Brand, Capability, type Model } from "#bridge/providers.ts";
import { rank } from "#bridge/search.ts";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export const costKinds = ["subscription", "free", "cheap"] as const;
export type CostKind = (typeof costKinds)[number];

const cheapPerMillion = 1;

const ModelFilters = Schema.Struct({
  providers: Schema.Array(Schema.String),
  capabilities: Schema.Array(Capability),
  costs: Schema.Array(Schema.Literals(costKinds)),
  makers: Schema.Array(Schema.String),
});
export type ModelFilters = typeof ModelFilters.Type;

export const noFilters: ModelFilters = { providers: [], capabilities: [], costs: [], makers: [] };

const savedFilters = createPreference("chat.modelFilters", ModelFilters, noFilters);

export function useSavedFilters() {
  return usePreference(savedFilters);
}

interface Available {
  providers: readonly Brand[];
  makers: readonly Brand[];
}

function keepListed(ids: readonly string[], brands: readonly Brand[]) {
  return ids.filter((id) => brands.some((brand) => brand.id === id));
}

export function keepAvailable(
  filters: ModelFilters,
  { providers, makers }: Available,
): ModelFilters {
  return {
    ...filters,
    providers: keepListed(filters.providers, providers),
    makers: keepListed(filters.makers, makers),
  };
}

export const costLabels: Record<CostKind, string> = {
  subscription: "With your subscription",
  free: "Free",
  cheap: "Under $1 per million tokens",
};

const costTests: Record<CostKind, (model: Model) => boolean> = {
  subscription: ({ pricing }) => pricing._tag === "Subscription",
  free: ({ pricing }) =>
    pricing._tag === "Metered" && pricing.inputPerMillion === 0 && pricing.outputPerMillion === 0,
  cheap: ({ pricing }) => pricing._tag === "Metered" && pricing.inputPerMillion < cheapPerMillion,
};

export function countFilters(filters: ModelFilters) {
  return Object.values(filters).reduce((count, values) => count + values.length, 0);
}

export function matchesFilters({ provider, model }: ModelOption, filters: ModelFilters) {
  const { providers, capabilities, costs, makers } = filters;
  return (
    (providers.length === 0 || providers.includes(provider.id)) &&
    capabilities.every((capability) => model.capabilities.includes(capability)) &&
    (costs.length === 0 || costs.some((cost) => costTests[cost](model))) &&
    (makers.length === 0 || makers.includes(model.maker.id))
  );
}

function matchesWords({ provider, model }: ModelOption, words: readonly string[]) {
  const text = `${model.maker.name} ${model.name} ${model.id} ${provider.name}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

export function searchOptions(options: readonly ModelOption[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  const matches = options
    .filter((option) => matchesWords(option, words))
    .map((option) => ({
      label: option.model.name,
      keywords: [`${option.model.maker.name} ${option.model.name}`, option.model.id],
      option,
    }));
  return rank(matches, query.trim()).map(({ option }) => option);
}

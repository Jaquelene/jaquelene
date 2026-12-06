import type { ProviderId } from "#bridge/providers.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStore } from "#renderer/store.ts";

export const providers = createLiveValue((backend) => backend.WatchProviders());

export function providerSettingsPath(id: ProviderId) {
  return `/settings/providers/${id}` as const;
}

export function useModelName<Model extends string | null>(provider: string | null, model: Model) {
  const models = useStore(providers)?.find(({ id }) => id === provider)?.models;
  return (models?._tag === "Ready" && models.models.find(({ id }) => id === model)?.name) || model;
}

import type { ProviderId } from "#bridge/providers.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const providers = createLiveValue((backend) => backend.WatchProviders());

export function providerSettingsPath(id: ProviderId) {
  return `/settings/providers/${id}` as const;
}

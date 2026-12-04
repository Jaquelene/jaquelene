import { type ProviderId, providerKinds } from "#bridge/providers.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const providers = createLiveValue((backend) => backend.WatchProviders());

export function providerSettingsPath(id: ProviderId) {
  return providerKinds[id] === "api" ? "/settings/providers" : "/settings/assistant/accounts";
}

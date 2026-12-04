import type { ProviderId } from "#bridge/providers.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const providers = createLiveValue((backend) => backend.WatchProviders());

export const providerSettingsPaths = {
  openrouter: "/settings/providers",
  codex: "/settings/assistant/accounts",
  claude: "/settings/assistant/accounts",
} as const satisfies Record<ProviderId, string>;

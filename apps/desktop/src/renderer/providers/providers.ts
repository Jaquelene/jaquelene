import { createLiveValue } from "#renderer/backend/live-value.ts";

export const providers = createLiveValue((backend) => backend.WatchProviders());

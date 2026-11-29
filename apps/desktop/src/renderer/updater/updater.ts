import { createLiveValue } from "#renderer/backend/live-value.ts";

export const updater = createLiveValue((backend) => backend.WatchUpdater());

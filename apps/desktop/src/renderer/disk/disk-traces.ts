import { createLiveValue } from "#renderer/backend/live-value.ts";

export const diskTraces = createLiveValue((backend) => backend.WatchDiskTraces());

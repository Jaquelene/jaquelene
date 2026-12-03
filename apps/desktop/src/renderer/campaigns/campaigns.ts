import { createLiveValue } from "#renderer/backend/live-value.ts";

export const campaigns = createLiveValue((backend) => backend.WatchChats({ kind: "campaign" }));

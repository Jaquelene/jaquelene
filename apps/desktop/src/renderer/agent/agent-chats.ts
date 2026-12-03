import { createLiveValue } from "#renderer/backend/live-value.ts";

export const agentChats = createLiveValue((backend) => backend.WatchChats({ kind: "agent" }));

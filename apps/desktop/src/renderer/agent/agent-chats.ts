import { createLiveValue } from "#renderer/backend/live-value.ts";

export const agentChats = createLiveValue((backend) => backend.WatchChats({ kind: "agent" }));

export const newChatTitle = "New chat";

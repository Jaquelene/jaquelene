import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const agentChats = createLiveValue((backend) => backend.WatchChats({ kind: "agent" }));

export const newChatTitle = "New chat";

export function agentChatLink(chatId: string) {
  return linkOptions({ to: "/agent/$chatId", params: { chatId } });
}

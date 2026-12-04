import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const assistantChats = createLiveValue((backend) =>
  backend.WatchChats({ kind: "assistant" }),
);

export const newChatTitle = "New chat";

export function assistantChatLink(chatId: string) {
  return linkOptions({ to: "/assistant/$chatId", params: { chatId } });
}

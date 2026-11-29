import { useParams } from "@tanstack/react-router";
import { chats } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";

export function useChatItems() {
  const list = useStore(chats) ?? [];
  return {
    items: list.map(({ id, title }) => ({ id, name: title })),
    openId: useParams({ strict: false, select: ({ chatId }) => chatId }),
  };
}

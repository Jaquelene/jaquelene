import { useEffect } from "react";
import type { Chat } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { type ReadableStore, useStore, useStoreSelection } from "#renderer/store.ts";
import { windowFocus } from "#renderer/window-focus.ts";

export function useMarkRead(
  chatId: string | null,
  chats: ReadableStore<readonly Chat[] | undefined>,
) {
  const isFocused = useStore(windowFocus);
  const isUnread = useStoreSelection(
    chats,
    (list) => list?.some(({ id, unread }) => id === chatId && unread) ?? false,
  );

  useEffect(() => {
    if (chatId && isFocused && isUnread) {
      callBackend((backend) => backend.MarkChatRead({ chatId })).catch(() => {});
    }
  }, [chatId, isFocused, isUnread]);
}

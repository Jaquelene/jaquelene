import { useEffect } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValues } from "#renderer/backend/live-value.ts";

export const chatStatistics = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchChatStatistics({ chatId }),
);

export type LiveChatStatistics = ReturnType<typeof chatStatistics>;

export function useRecordOpen(chatId: string | null) {
  useEffect(() => {
    if (chatId) void callBackend((backend) => backend.RecordChatOpened({ chatId }));
  }, [chatId]);
}

import { useEffect } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { loadLiveValue } from "#renderer/backend/live-value.ts";

export type LiveChatStatistics = Awaited<ReturnType<typeof loadChatStatistics>>;

export function loadChatStatistics(chatId: string) {
  return loadLiveValue((backend) => backend.WatchChatStatistics({ chatId }));
}

export function useRecordOpen(chatId: string | null) {
  useEffect(() => {
    if (chatId) void callBackend((backend) => backend.RecordChatOpened({ chatId }));
  }, [chatId]);
}

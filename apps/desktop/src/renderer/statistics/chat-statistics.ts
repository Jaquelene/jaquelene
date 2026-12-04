import { useEffect } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue, createLiveValues } from "#renderer/backend/live-value.ts";

const chatStatistics = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchChatStatistics({ chatId }),
);

export type LiveChatStatistics = ReturnType<typeof chatStatistics>;

export async function loadChatStatistics(chatId: string) {
  const statistics = chatStatistics(chatId);
  await statistics.load();
  return statistics;
}

export const overallStatistics = createLiveValue((backend) => backend.WatchOverallStatistics());

export function useRecordOpen(chatId: string | null) {
  useEffect(() => {
    if (chatId) void callBackend((backend) => backend.RecordChatOpened({ chatId }));
  }, [chatId]);
}

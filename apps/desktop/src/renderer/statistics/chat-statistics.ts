import { loadLiveValue } from "#renderer/backend/live-value.ts";

export type LiveChatStatistics = Awaited<ReturnType<typeof loadChatStatistics>>;

export function loadChatStatistics(chatId: string) {
  return loadLiveValue((backend) => backend.WatchChatStatistics({ chatId }));
}

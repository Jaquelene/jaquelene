import { createLiveValue } from "#renderer/backend/live-value.ts";

export type LiveChatStatistics = Awaited<ReturnType<typeof loadChatStatistics>>;

export async function loadChatStatistics(chatId: string) {
  const statistics = createLiveValue((backend) => backend.WatchChatStatistics({ chatId }));
  await statistics.load();
  return statistics;
}

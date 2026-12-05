import type { ChatUsageRecord } from "#bridge/usage.ts";
import { createLiveValues } from "#renderer/backend/live-value.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

export const chatUsage = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchChatUsage({ chatId }),
);

export type ChatUsage = ReturnType<typeof chatUsage>;

export const chatContextTokens = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchContextTokens({ chatId }),
);

export type LiveContextTokens = ReturnType<typeof chatContextTokens>;

export function formatUsageTotal(
  records: readonly ChatUsageRecord[],
  measure: "cost" | "inputTokens" | "outputTokens",
  format: (total: number | null) => string,
) {
  if (records.length === 0) return "–";
  const values = records.map((record) => record[measure]);
  const total = sumKnown(values);
  const isPartial = total !== null && values.includes(null);
  return isPartial ? `${format(total)}+` : format(total);
}

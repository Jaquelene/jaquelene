import type { ChatMessage } from "#bridge/chats.ts";
import type { ChatUsageRecord } from "#bridge/usage.ts";
import { createLiveValues } from "#renderer/backend/live-value.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

export const chatUsage = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchChatUsage({ chatId }),
);

export type ChatUsage = ReturnType<typeof chatUsage>;

export function getContextTokens(
  messages: readonly ChatMessage[],
  records: readonly ChatUsageRecord[],
) {
  const tokens = new Map(
    records
      .filter(({ kind }) => kind === "reply")
      .map(({ messageId, inputTokens, outputTokens }) => [
        messageId,
        inputTokens === null || outputTokens === null ? undefined : inputTokens + outputTokens,
      ]),
  );
  return messages.map(({ id }) => tokens.get(id)).findLast((count) => count !== undefined);
}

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

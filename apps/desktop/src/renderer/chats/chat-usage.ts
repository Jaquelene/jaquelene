import type { ChatMessage } from "#bridge/chats.ts";
import type { ReplyUsage } from "#bridge/usage.ts";
import { loadLiveValue } from "#renderer/backend/live-value.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

export type ChatUsage = Awaited<ReturnType<typeof loadChatUsage>>;

export function loadChatUsage(chatId: string) {
  return loadLiveValue((backend) => backend.WatchChatUsage({ chatId }));
}

export function getContextTokens(messages: readonly ChatMessage[], replies: readonly ReplyUsage[]) {
  const tokens = new Map(
    replies
      .filter(({ kind }) => kind === "reply")
      .map(({ messageId, inputTokens, outputTokens }) => [
        messageId,
        inputTokens === null || outputTokens === null ? undefined : inputTokens + outputTokens,
      ]),
  );
  return messages.map(({ id }) => tokens.get(id)).findLast((count) => count !== undefined);
}

export function formatUsageTotal(
  replies: readonly ReplyUsage[],
  measure: "cost" | "inputTokens" | "outputTokens",
  format: (total: number | null) => string,
) {
  if (replies.length === 0) return "–";
  const values = replies.map((reply) => reply[measure]);
  const total = sumKnown(values);
  const isPartial = total !== null && values.includes(null);
  return isPartial ? `${format(total)}+` : format(total);
}

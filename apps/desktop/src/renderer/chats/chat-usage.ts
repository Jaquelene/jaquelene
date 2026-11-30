import type { ChatMessage } from "#bridge/chats.ts";
import type { ReplyUsage } from "#bridge/usage.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export type ChatUsage = Awaited<ReturnType<typeof loadChatUsage>>;

export async function loadChatUsage(chatId: string) {
  const usage = createLiveValue((backend) => backend.WatchChatUsage({ chatId }));
  await usage.load();
  return usage;
}

export function getContextTokens(messages: readonly ChatMessage[], replies: readonly ReplyUsage[]) {
  const tokens = new Map(
    replies.map(({ messageId, inputTokens, outputTokens }) => [
      messageId,
      inputTokens === null || outputTokens === null ? undefined : inputTokens + outputTokens,
    ]),
  );
  return messages.map(({ id }) => tokens.get(id)).findLast((count) => count !== undefined);
}

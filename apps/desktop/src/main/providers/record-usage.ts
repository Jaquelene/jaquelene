import { randomUUID } from "node:crypto";
import { Effect, Stream } from "effect";
import type { ProviderId } from "#bridge/providers.ts";
import type { ChatProvider, ReplyChunk } from "#main/providers/chat-provider.ts";
import type { UsageRecord, UsageStore } from "#main/usage/usage-store.ts";

export function recordUsage(
  store: UsageStore["Service"],
  provider: ProviderId,
  chatProvider: ChatProvider,
): ChatProvider {
  return {
    ...chatProvider,
    reply: (request) =>
      Stream.suspend(() => {
        let saved = false;
        let record: UsageRecord = {
          id: randomUUID(),
          provider,
          model: request.model,
          upstreamProvider: null,
          generationId: null,
          chatId: request.chatId,
          messageId: request.messageId,
          inputTokens: null,
          cachedInputTokens: null,
          cacheWriteTokens: null,
          outputTokens: null,
          reasoningTokens: null,
          cost: null,
          createdAt: Date.now(),
        };

        const save = ({ upstreamProvider, generationId, usage }: ReplyChunk) =>
          Effect.suspend(() => {
            if (saved && !usage) return Effect.void;
            saved = true;
            record = {
              ...record,
              ...usage,
              upstreamProvider: upstreamProvider ?? record.upstreamProvider,
              generationId: generationId ?? record.generationId,
            };
            return Effect.ignoreCause(store.save(record), { log: true });
          });

        return Stream.tap(chatProvider.reply(request), save);
      }),
  };
}

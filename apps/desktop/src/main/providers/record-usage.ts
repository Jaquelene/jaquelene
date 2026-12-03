import { randomUUID } from "node:crypto";
import { Effect, Stream } from "effect";
import type { ProviderId } from "#bridge/providers.ts";
import {
  type ChatProvider,
  getReplyResult,
  type ReplyEvent,
} from "#main/providers/chat-provider.ts";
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
          usage: null,
          outcome: null,
          failureReason: null,
          createdAt: Date.now(),
        };

        const save = Effect.suspend(() => {
          saved = true;
          return Effect.ignoreCause(store.save(record), { log: true });
        });

        const update = (event: ReplyEvent) =>
          Effect.suspend(() => {
            if (event._tag === "Served") {
              const { upstreamProvider, generationId } = event;
              record = { ...record, upstreamProvider, generationId };
            } else if (event._tag === "Usage") {
              record = { ...record, usage: event.usage };
            } else if (saved) {
              return Effect.void;
            }
            return save;
          });

        return chatProvider.reply(request).pipe(
          Stream.tap(update),
          Stream.onExit((exit) => {
            const result = getReplyResult(exit);
            const failureReason = result.status === "failed" ? result.error.reason : null;
            record = { ...record, outcome: result.status, failureReason };
            return save;
          }),
        );
      }),
  };
}

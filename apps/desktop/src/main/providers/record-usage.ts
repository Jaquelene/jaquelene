import { randomUUID } from "node:crypto";
import type { ModelEvent, ModelRequest } from "@jaquelene/api-harness";
import { Effect, Stream } from "effect";
import type { ProviderId } from "#bridge/providers.ts";
import {
  getReplyResult,
  type ReplyError,
  type ReplyEvent,
  type ReplyRequest,
} from "#main/providers/chat-provider.ts";
import type { UsageRecord, UsageStore } from "#main/usage/usage-store.ts";

type UsageTarget = Pick<
  UsageRecord,
  "kind" | "provider" | "model" | "chatId" | "messageId" | "inputCharacters"
>;

export function usageTarget(
  provider: ProviderId,
  { purpose, model, chatId, messageId }: ReplyRequest,
  inputCharacters: number | null,
): UsageTarget {
  return { kind: purpose, provider, model, chatId, messageId, inputCharacters };
}

export function countInputCharacters({ messages, tools }: ModelRequest) {
  if (messages.some((message) => "images" in message && message.images?.length)) return null;
  return messages.reduce(
    (total, message) =>
      total +
      message.content.length +
      (message.role === "assistant" && message.toolCalls
        ? JSON.stringify(message.toolCalls).length
        : 0),
    tools.length > 0 ? JSON.stringify(tools).length : 0,
  );
}

export function recordUsage<Event extends ReplyEvent | ModelEvent, R>(
  store: UsageStore["Service"],
  target: UsageTarget,
  events: Stream.Stream<Event, ReplyError, R>,
): Stream.Stream<Event, ReplyError, R> {
  return Stream.suspend(() => {
    let saved = false;
    let record: UsageRecord = {
      ...target,
      id: randomUUID(),
      upstreamProvider: null,
      generationId: null,
      contextWindow: null,
      usage: null,
      outcome: null,
      failureReason: null,
      createdAt: Date.now(),
    };

    const save = Effect.suspend(() => {
      saved = true;
      return Effect.ignoreCause(store.save(record), { log: true });
    });

    const update = (event: ReplyEvent | ModelEvent) =>
      Effect.suspend(() => {
        if (event._tag === "Served") {
          const { upstreamProvider, generationId } = event;
          record = { ...record, upstreamProvider, generationId };
        } else if (event._tag === "Usage") {
          record = { ...record, usage: event.usage };
        } else if (event._tag === "ContextWindow") {
          record = { ...record, contextWindow: event.tokens };
        } else if (saved) {
          return Effect.void;
        }
        return save;
      });

    return events.pipe(
      Stream.tap(update),
      Stream.onExit((exit) => {
        const result = getReplyResult(exit);
        const failureReason = result.status === "failed" ? result.error.reason : null;
        record = { ...record, outcome: result.status, failureReason };
        return save;
      }),
    );
  });
}

import { Effect, FiberMap, Option, Schedule, SubscriptionRef } from "effect";
import type { ChatMessage } from "#bridge/chats.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { logFailure } from "#main/log.ts";
import { runQuery } from "#main/storage/run-query.ts";

const saveInterval = "1 second";

export const makePendingReplies = Effect.fnUntraced(function* (
  onFinished: (chatId: string, reply: ChatMessage) => Effect.Effect<void>,
) {
  const store = yield* ChatStore;
  const replies = new Map<string, ChatMessage>();
  const saved = new WeakSet<ChatMessage>();
  const replying = yield* SubscriptionRef.make<ReadonlyArray<string>>([]);

  const markReplying = (chatId: string, isReplying: boolean) =>
    SubscriptionRef.updateSome(replying, (ids) =>
      ids.includes(chatId) === isReplying
        ? Option.none()
        : Option.some(isReplying ? [...ids, chatId] : ids.filter((id) => id !== chatId)),
    );

  const trySave = (chatId: string) =>
    Effect.suspend(() => {
      const reply = replies.get(chatId);
      if (!reply || saved.has(reply)) return Effect.void;
      return Effect.flatMap(store.trySaveReply(reply), (isUpdated) => {
        saved.add(reply);
        if (reply.status === "streaming") return Effect.void;
        if (replies.get(chatId) === reply) replies.delete(chatId);
        return isUpdated ? onFinished(chatId, reply) : Effect.void;
      });
    });

  const save = (chatId: string) => runQuery(trySave(chatId));

  yield* Effect.addFinalizer(() =>
    Effect.forEach(
      replies.keys(),
      (chatId) =>
        Effect.ignoreCause(save(chatId), {
          log: "Error",
          message: "Couldn't save a reply before quitting",
        }),
      { concurrency: "unbounded", discard: true },
    ),
  );
  const saving = yield* FiberMap.make<string>();

  const keepSaving = (chatId: string) =>
    trySave(chatId).pipe(
      Effect.catch((error) =>
        Effect.andThen(
          logFailure("Couldn't save a reply, so it will be retried", error),
          Effect.retry(trySave(chatId), Schedule.spaced(saveInterval)),
        ),
      ),
      Effect.repeat({
        schedule: Schedule.spaced(saveInterval),
        while: () => replies.has(chatId),
      }),
    );

  return {
    get: (chatId: string) => replies.get(chatId),
    set: (chatId: string, reply: ChatMessage) =>
      Effect.suspend(() => {
        replies.set(chatId, reply);
        const isStreaming = reply.status === "streaming";
        return FiberMap.run(saving, chatId, keepSaving(chatId), {
          onlyIfMissing: isStreaming,
        }).pipe(Effect.andThen(markReplying(chatId, isStreaming)));
      }),
    replying: SubscriptionRef.changes(replying),
    save,
  };
});

import { randomUUID } from "node:crypto";
import { type ChatChunk, streamChat } from "@jaquelene/openrouter/chat";
import {
  Cause,
  Context,
  Effect,
  Exit,
  FiberMap,
  Layer,
  PubSub,
  Schedule,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import { HttpClient } from "effect/http";
import {
  type Chat,
  ChatBusy,
  type ChatEvent,
  type ChatMessage,
  ChatNotFound,
} from "#bridge/chats.ts";
import { ChatStore, type StoredMessage, type Turn } from "#main/chats/chat-store.ts";
import { describeChatError, ReplyError } from "#main/chats/reply-error.ts";
import { OpenRouter } from "#main/providers/openrouter.ts";

const titleLength = 80;
const updateInterval = "33 millis";
const maxChunksPerUpdate = 256;
const saveInterval = "1 second";

interface NewMessage {
  readonly text: string;
  readonly model: string;
}

function createMessage(
  fields: Pick<StoredMessage, "role" | "status" | "text" | "model">,
): StoredMessage {
  return {
    ...fields,
    id: randomUUID(),
    error: null,
    provider: null,
    generationId: null,
    cost: null,
  };
}

function createTurn({ text, model }: NewMessage): Turn {
  return {
    prompt: createMessage({ role: "user", status: "complete", text, model }),
    reply: createMessage({ role: "assistant", status: "streaming", text: "", model }),
  };
}

function addChunk(reply: StoredMessage, chunk: ChatChunk): StoredMessage {
  return {
    ...reply,
    text: reply.text + chunk.text,
    provider: chunk.provider ?? reply.provider,
    generationId: chunk.generationId ?? reply.generationId,
    cost: chunk.cost ?? reply.cost,
  };
}

function toChatMessage({ id, role, status, text, error }: StoredMessage): ChatMessage {
  return { id, role, status, text, error };
}

function getOutcome(exit: Exit.Exit<unknown, ReplyError>): Pick<StoredMessage, "status" | "error"> {
  if (Exit.isSuccess(exit)) return { status: "complete", error: null };
  if (Cause.hasInterruptsOnly(exit.cause)) return { status: "stopped", error: null };
  const error = Cause.squash(exit.cause);
  return {
    status: "failed",
    error: error instanceof ReplyError ? error.message : "Something went wrong.",
  };
}

export class Chats extends Context.Service<
  Chats,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Chat>>;
    readonly watch: (chatId: string) => Stream.Stream<ChatEvent, ChatNotFound>;
    readonly start: (message: NewMessage) => Effect.Effect<Chat>;
    readonly send: (
      chatId: string,
      message: NewMessage,
    ) => Effect.Effect<void, ChatNotFound | ChatBusy>;
    readonly stop: (chatId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Chats") {
  static readonly layer = Layer.effect(Chats)(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const openRouter = yield* OpenRouter;
      const store = yield* ChatStore;
      yield* store.stopUnfinishedReplies;

      const chats = yield* SubscriptionRef.make(yield* store.list);
      const events = yield* PubSub.unbounded<{ chatId: string; message: StoredMessage }>();
      const replies = new Map<string, StoredMessage>();
      const running = yield* FiberMap.make<string>();
      const lock = yield* Semaphore.make(1);

      const refreshChats = Effect.flatMap(store.list, (list) => SubscriptionRef.set(chats, list));

      const findChat = (chatId: string) =>
        Effect.flatMap(SubscriptionRef.get(chats), (list) => {
          const chat = list.find(({ id }) => id === chatId);
          return chat ? Effect.succeed(chat) : new ChatNotFound();
        });

      const publish = (chatId: string, message: StoredMessage) =>
        PubSub.publish(events, { chatId, message });

      const updateReply = (chatId: string, chunks: ReadonlyArray<ChatChunk>) =>
        Effect.suspend(() => {
          const reply = replies.get(chatId);
          if (!reply) return Effect.void;
          const updated = chunks.reduce(addChunk, reply);
          replies.set(chatId, updated);
          return publish(chatId, updated);
        });

      const saveWhileReplying = (chatId: string) => {
        let saved: StoredMessage | undefined;
        return Effect.suspend(() => {
          const reply = replies.get(chatId);
          if (!reply || reply === saved) return Effect.void;
          saved = reply;
          return store.saveReply(reply);
        }).pipe(Effect.ignoreCause({ log: true }), Effect.repeat(Schedule.spaced(saveInterval)));
      };

      const generate = Effect.fnUntraced(function* (chatId: string, model: string) {
        const credentials = yield* openRouter.credentials.pipe(
          Effect.mapError(() => new ReplyError({ message: "Couldn’t read your OpenRouter key." })),
        );
        if (!credentials) {
          return yield* new ReplyError({
            message: "Connect OpenRouter in Settings › Providers to chat.",
          });
        }

        const history = yield* store.messages(chatId);
        yield* streamChat({
          ...credentials,
          model,
          sessionId: chatId,
          messages: history
            .filter(({ text }) => text !== "")
            .map(({ role, text }) => ({ role, content: text })),
        }).pipe(
          Stream.groupedWithin(maxChunksPerUpdate, updateInterval),
          Stream.runForEach((chunks) => updateReply(chatId, chunks)),
          Effect.provideService(HttpClient.HttpClient, http),
          Effect.mapError(
            ({ reason, detail }) => new ReplyError({ message: describeChatError(reason, detail) }),
          ),
        );
        if (!replies.get(chatId)?.text) {
          return yield* new ReplyError({ message: "The model didn’t write a reply." });
        }
      });

      const finishReply = Effect.fnUntraced(function* (
        chatId: string,
        exit: Exit.Exit<unknown, ReplyError>,
      ) {
        const reply = replies.get(chatId);
        if (!reply) return;
        const finished = { ...reply, ...getOutcome(exit) };
        replies.delete(chatId);
        yield* publish(chatId, finished);
        yield* store.saveReply(finished);
      });

      const startReply = (chatId: string, { reply }: Turn) =>
        Effect.suspend(() => {
          replies.set(chatId, reply);
          return FiberMap.run(
            running,
            chatId,
            generate(chatId, reply.model).pipe(
              Effect.raceFirst(saveWhileReplying(chatId)),
              Effect.onExit((exit) => finishReply(chatId, exit)),
              Effect.catchCause((cause) =>
                Cause.hasDies(cause) ? Effect.logError("A reply crashed", cause) : Effect.void,
              ),
            ),
          );
        });

      return Chats.of({
        changes: SubscriptionRef.changes(chats),
        watch: (chatId) =>
          Stream.unwrap(
            Effect.gen(function* () {
              const subscription = yield* PubSub.subscribe(events);
              const chat = yield* findChat(chatId);
              const stored = yield* store.messages(chatId);
              const reply = replies.get(chatId);
              const messages = stored.map((message) =>
                toChatMessage(message.id === reply?.id ? reply : message),
              );
              return Stream.concat(
                Stream.succeed<ChatEvent>({ _tag: "Opened", chat, messages }),
                Stream.fromSubscription(subscription).pipe(
                  Stream.filter((event) => event.chatId === chatId),
                  Stream.map(({ message }): ChatEvent => ({
                    _tag: "MessageChanged",
                    message: toChatMessage(message),
                  })),
                ),
              );
            }),
          ),
        start: Effect.fnUntraced(
          function* (message) {
            const title = message.text.split("\n", 1)[0]?.slice(0, titleLength) ?? "";
            const chat: Chat = { id: randomUUID(), title, model: message.model };
            const turn = createTurn(message);
            yield* store.create(chat, turn);
            yield* refreshChats;
            yield* startReply(chat.id, turn);
            return chat;
          },
          Effect.uninterruptible,
          Semaphore.withPermit(lock),
        ),
        send: Effect.fnUntraced(
          function* (chatId, message) {
            yield* findChat(chatId);
            if (replies.has(chatId)) return yield* new ChatBusy();
            const turn = createTurn(message);
            yield* store.append(chatId, turn);
            yield* refreshChats;
            yield* publish(chatId, turn.prompt);
            yield* publish(chatId, turn.reply);
            yield* startReply(chatId, turn);
          },
          Effect.uninterruptible,
          Semaphore.withPermit(lock),
        ),
        stop: (chatId) =>
          FiberMap.remove(running, chatId).pipe(
            Effect.andThen(finishReply(chatId, Exit.interrupt())),
            Semaphore.withPermit(lock),
          ),
      });
    }),
  );
}

import { randomUUID } from "node:crypto";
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
import {
  type Chat,
  ChatBusy,
  type ChatEvent,
  type ChatMessage,
  ChatNotFound,
} from "#bridge/chats.ts";
import { replaceNoteLinks } from "#bridge/notes.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { ChatStore, type StoredMessage, type Turn } from "#main/chats/chat-store.ts";
import { NoteStore } from "#main/notes/note-store.ts";
import { ChatProviders, type ReplyChunk, ReplyError } from "#main/providers/chat-provider.ts";

const titleLength = 80;
const updateInterval = "33 millis";
const maxChunksPerUpdate = 256;
const saveInterval = "1 second";

interface NewMessage {
  readonly text: string;
  readonly choice: ModelChoice;
}

function createMessage(
  fields: Pick<StoredMessage, "role" | "status" | "text">,
  choice: ModelChoice,
): StoredMessage {
  const id = randomUUID();
  return {
    ...fields,
    ...choice,
    id,
    versionIds: [id],
    thinking: "",
    error: null,
  };
}

function createReply(choice: ModelChoice) {
  return createMessage({ role: "assistant", status: "streaming", text: "" }, choice);
}

function createTurn({ text, choice }: NewMessage): Turn {
  return {
    prompt: createMessage({ role: "user", status: "complete", text }, choice),
    reply: createReply(choice),
  };
}

function addChunk(reply: StoredMessage, chunk: ReplyChunk): StoredMessage {
  return {
    ...reply,
    thinking: reply.thinking + chunk.thinking,
    text: reply.text + chunk.text,
  };
}

function toChatMessage({
  id,
  versionIds,
  role,
  status,
  thinking,
  text,
  error,
}: StoredMessage): ChatMessage {
  return { id, versionIds, role, status, thinking, text, error };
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
    readonly edit: (
      chatId: string,
      messageId: string,
      text: string,
    ) => Effect.Effect<void, ChatNotFound | ChatBusy>;
    readonly deleteMessages: (
      chatId: string,
      firstId: string,
      lastId: string,
    ) => Effect.Effect<void, ChatNotFound | ChatBusy>;
    readonly regenerate: (
      chatId: string,
      choice: ModelChoice,
    ) => Effect.Effect<void, ChatNotFound | ChatBusy>;
    readonly selectVersion: (
      chatId: string,
      messageId: string,
    ) => Effect.Effect<void, ChatNotFound | ChatBusy>;
    readonly stop: (chatId: string) => Effect.Effect<void>;
    readonly delete: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Chats") {
  static readonly layer = Layer.effect(Chats)(
    Effect.gen(function* () {
      const providers = yield* ChatProviders;
      const store = yield* ChatStore;
      const noteStore = yield* NoteStore;
      yield* store.stopUnfinishedReplies;

      const chats = yield* SubscriptionRef.make(yield* store.list);
      const events = yield* PubSub.unbounded<{ chatId: string; event: ChatEvent }>();
      const replies = new Map<string, StoredMessage>();
      const running = yield* FiberMap.make<string>();
      const lock = yield* Semaphore.make(1);
      const runExclusively = <A, E>(effect: Effect.Effect<A, E>) =>
        effect.pipe(Effect.uninterruptible, Semaphore.withPermit(lock));

      const refreshChats = Effect.flatMap(store.list, (list) => SubscriptionRef.set(chats, list));

      const findChat = (chatId: string) =>
        Effect.flatMap(SubscriptionRef.get(chats), (list) => {
          const chat = list.find(({ id }) => id === chatId);
          return chat ? Effect.succeed(chat) : new ChatNotFound();
        });

      const requireIdle = Effect.fnUntraced(function* (chatId: string) {
        yield* findChat(chatId);
        if (replies.has(chatId)) return yield* new ChatBusy();
      });

      const openChat = Effect.fnUntraced(function* (chatId: string) {
        const chat = yield* findChat(chatId);
        const stored = yield* store.messages(chatId);
        const reply = replies.get(chatId);
        const messages = stored.map((message) =>
          toChatMessage(message.id === reply?.id ? reply : message),
        );
        const event: ChatEvent = { _tag: "Opened", chat, messages };
        return event;
      });

      const reopenChat = (chatId: string) =>
        Effect.flatMap(openChat(chatId), (event) => PubSub.publish(events, { chatId, event }));

      const publishReply = (chatId: string, message: StoredMessage) =>
        PubSub.publish(events, {
          chatId,
          event: { _tag: "MessageChanged", message: toChatMessage(message) },
        });

      const updateReply = (chatId: string, chunks: ReadonlyArray<ReplyChunk>) =>
        Effect.suspend(() => {
          const reply = replies.get(chatId);
          if (!reply) return Effect.void;
          const updated = chunks.reduce(addChunk, reply);
          replies.set(chatId, updated);
          return publishReply(chatId, updated);
        });

      const saveWhileReplying = (chatId: string) => {
        let saved: StoredMessage | undefined;
        return Effect.suspend(() => {
          const reply = replies.get(chatId);
          if (!reply || reply === saved) return Effect.void;
          return Effect.map(store.saveReply(reply), () => {
            saved = reply;
          });
        }).pipe(Effect.ignoreCause({ log: true }), Effect.repeat(Schedule.spaced(saveInterval)));
      };

      const generate = Effect.fnUntraced(function* (
        chatId: string,
        { id: messageId, provider, model, effort }: StoredMessage,
      ) {
        const history = yield* store.messages(chatId);
        const notes = yield* noteStore.list;
        const messages = history
          .filter(({ text }) => text !== "")
          .map(({ role, text }) => ({ role, content: replaceNoteLinks(text, notes) }));

        yield* providers[provider].reply({ chatId, messageId, model, effort, messages }).pipe(
          Stream.groupedWithin(maxChunksPerUpdate, updateInterval),
          Stream.runForEach((chunks) => updateReply(chatId, chunks)),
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
        const announce = Effect.suspend(() => {
          replies.delete(chatId);
          return publishReply(chatId, finished);
        });
        yield* Effect.ensuring(store.saveReply(finished), announce);
      });

      const startReply = (chatId: string, reply: StoredMessage) =>
        Effect.suspend(() => {
          replies.set(chatId, reply);
          return FiberMap.run(
            running,
            chatId,
            generate(chatId, reply).pipe(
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
              return Stream.concat(
                Stream.succeed(yield* openChat(chatId)),
                Stream.fromSubscription(subscription).pipe(
                  Stream.filter((change) => change.chatId === chatId),
                  Stream.map(({ event }) => event),
                ),
              );
            }),
          ),
        start: Effect.fnUntraced(function* (message) {
          const text = replaceNoteLinks(message.text, yield* noteStore.list);
          const [firstLine = ""] = text.split("\n", 1);
          const title = Array.from(firstLine).slice(0, titleLength).join("");
          const chat: Chat = { id: randomUUID(), title, choice: message.choice };
          const turn = createTurn(message);
          yield* store.create(chat, turn);
          yield* refreshChats;
          yield* startReply(chat.id, turn.reply);
          return chat;
        }, runExclusively),
        send: Effect.fnUntraced(function* (chatId, message) {
          yield* requireIdle(chatId);
          const turn = createTurn(message);
          yield* store.append(chatId, turn);
          yield* refreshChats;
          yield* reopenChat(chatId);
          yield* startReply(chatId, turn.reply);
        }, runExclusively),
        edit: Effect.fnUntraced(function* (chatId, messageId, text) {
          yield* requireIdle(chatId);
          yield* store.editMessage(chatId, messageId, text);
          yield* reopenChat(chatId);
        }, runExclusively),
        deleteMessages: Effect.fnUntraced(function* (chatId, firstId, lastId) {
          yield* requireIdle(chatId);
          yield* store.deleteMessages(chatId, firstId, lastId);
          yield* reopenChat(chatId);
        }, runExclusively),
        regenerate: Effect.fnUntraced(function* (chatId, choice) {
          yield* requireIdle(chatId);
          const reply = yield* store.addReply(chatId, createReply(choice));
          yield* refreshChats;
          yield* reopenChat(chatId);
          yield* startReply(chatId, reply);
        }, runExclusively),
        selectVersion: Effect.fnUntraced(function* (chatId, messageId) {
          yield* requireIdle(chatId);
          yield* store.selectVersion(chatId, messageId);
          yield* reopenChat(chatId);
        }, runExclusively),
        stop: (chatId) => FiberMap.remove(running, chatId).pipe(Semaphore.withPermit(lock)),
        delete: Effect.fnUntraced(function* (chatIds) {
          yield* Effect.forEach(chatIds, (chatId) => FiberMap.remove(running, chatId), {
            concurrency: "unbounded",
            discard: true,
          });
          yield* store.delete(chatIds);
          yield* refreshChats;
        }, runExclusively),
      });
    }),
  );
}

import {
  Cause,
  Context,
  Effect,
  Exit,
  FiberMap,
  Layer,
  PubSub,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import {
  canUse,
  type Chat,
  ChatBusy,
  type ChatEvent,
  type ChatKind,
  type ChatMessage,
  ChatNotFound,
  turnedOffProviders,
} from "#bridge/chats.ts";
import type { CompactionOutcome } from "#bridge/compaction.ts";
import type { ModelChoice, ProviderId } from "#bridge/providers.ts";
import { type CompactionStep, isToolStep, type ReplyStep, type ToolStep } from "#bridge/steps.ts";
import { Assets } from "#main/assets/assets.ts";
import { detailSize, toImageUrl } from "#main/assets/model-images.ts";
import { buildConversation } from "#main/chats/build-conversation.ts";
import { ChatBriefs } from "#main/chats/chat-briefs.ts";
import { ChatStore, endsUnread } from "#main/chats/chat-store.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { HarnessSessions, hashInstructions } from "#main/chats/harness-sessions.ts";
import { makeMentionSnapshots, type MentionSnapshots } from "#main/chats/message-knowledge.ts";
import { makePendingReplies } from "#main/chats/pending-replies.ts";
import { type CompactionRequest, Compactor, uncompacted } from "#main/compaction/compactor.ts";
import {
  ChatProviders,
  getReplyResult,
  ReplyError,
  type ReplyEvent,
  type WritingEvent,
} from "#main/providers/chat-provider.ts";
import { Settings } from "#main/settings/settings.ts";
import { describeTool, settleTool } from "#main/tools/tool-steps.ts";

const updateInterval = "33 millis";
const maxEventsPerUpdate = 256;
const paragraphBreak = "\n\n";

interface NewMessage {
  readonly text: string;
  readonly imageIds?: ReadonlyArray<string>;
  readonly choice: ModelChoice;
}

function createPrompt(text: string, imageIds: ReadonlyArray<string>, mentions: MentionSnapshots) {
  return createMessage({ role: "user", status: "complete", text, imageIds, ...mentions });
}

function createReply() {
  return createMessage({ role: "assistant", status: "streaming", text: "" });
}

export interface ChatActivity {
  readonly chatId: string;
  readonly action: "send" | "edit" | "delete" | "regenerate" | "selectVersion" | "finishReply";
}

type ToolEvent = Extract<ReplyEvent, { _tag: "ToolStarted" | "ToolFinished" }>;

function isToolEvent(event: ReplyEvent): event is ToolEvent {
  return event._tag === "ToolStarted" || event._tag === "ToolFinished";
}

function isWriting(event: ReplyEvent): event is WritingEvent {
  return event._tag === "Text" || event._tag === "Thinking";
}

function isShown(event: ReplyEvent): event is WritingEvent | ToolEvent {
  return isWriting(event) || isToolEvent(event);
}

function openThought(reply: ChatMessage) {
  const last = reply.steps.at(-1);
  return last?._tag === "Thought" && last.tookMs === null ? last : undefined;
}

function closeThought(reply: ChatMessage): ChatMessage {
  const thought = openThought(reply);
  if (!thought) return reply;
  const closed = { ...thought, tookMs: Date.now() - thought.startedAt };
  return { ...reply, steps: [...reply.steps.slice(0, -1), closed] };
}

function addThinking(reply: ChatMessage, text: string): ChatMessage {
  const thought = openThought(reply);
  return thought
    ? { ...reply, steps: [...reply.steps.slice(0, -1), { ...thought, text: thought.text + text }] }
    : {
        ...reply,
        steps: [...reply.steps, { _tag: "Thought", text, startedAt: Date.now(), tookMs: null }],
      };
}

function addWriting(reply: ChatMessage, { _tag, text }: WritingEvent): ChatMessage {
  if (_tag === "Thinking") return addThinking(reply, text);
  const closed = closeThought(reply);
  return { ...closed, text: closed.text + text };
}

function isSameCall(step: ReplyStep, callId: string) {
  return isToolStep(step) && step.callId === callId;
}

function withStep(reply: ChatMessage, step: ToolStep): ChatMessage {
  if (reply.steps.some((known) => isSameCall(known, step.callId))) {
    return {
      ...reply,
      steps: reply.steps.map((known) => (isSameCall(known, step.callId) ? step : known)),
    };
  }
  const closed = closeThought(reply);
  const text = closed.text.endsWith(paragraphBreak)
    ? closed.text
    : closed.text && closed.text + paragraphBreak;
  return { ...closed, text, steps: [...closed.steps, step] };
}

function addToolEvent(reply: ChatMessage, event: ToolEvent): ChatMessage {
  const known = reply.steps.filter(isToolStep).find(({ callId }) => callId === event.call.id);
  if (event._tag === "ToolStarted") {
    return withStep(reply, known ?? describeTool(event.call, Date.now()));
  }
  const { call, result, failed, tookMs } = event;
  const step = known ?? describeTool(call, Date.now() - (tookMs ?? 0));
  return withStep(reply, finishStep(settleTool(step, result, failed), tookMs ?? undefined));
}

function addEvent(reply: ChatMessage, event: WritingEvent | ToolEvent): ChatMessage {
  return isWriting(event) ? addWriting(reply, event) : addToolEvent(reply, event);
}

function withCompaction(reply: ChatMessage, step: CompactionStep): ChatMessage {
  const others = reply.steps.filter(({ _tag }) => _tag !== "Compaction");
  return { ...reply, steps: [step, ...others] };
}

function finishStep(step: ToolStep, tookMs = Date.now() - step.startedAt) {
  return { ...step, tookMs };
}

function getOutcome(
  exit: Exit.Exit<unknown, ReplyError>,
  isStoppedByYou: boolean,
): Pick<ChatMessage, "status" | "error"> {
  const result = getReplyResult(exit);
  if (result.status === "failed") return { status: "failed", error: result.error.message };
  if (result.status === "stopped" && !isStoppedByYou) return { status: "interrupted", error: null };
  return { status: result.status, error: null };
}

export class Chats extends Context.Service<
  Chats,
  {
    readonly changes: (kind: ChatKind) => Stream.Stream<ReadonlyArray<Chat>>;
    readonly replying: Stream.Stream<ReadonlyArray<string>>;
    readonly activity: Stream.Stream<ChatActivity>;
    readonly refresh: Effect.Effect<void>;
    readonly watch: (chatId: string) => Stream.Stream<ChatEvent, ChatNotFound>;
    readonly loadOlder: (chatId: string, beforeId: string) => Effect.Effect<void, ChatNotFound>;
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
    readonly offerCompaction: (
      chatId: string,
      choice: ModelChoice,
    ) => Effect.Effect<number | null, ChatNotFound>;
    readonly compact: (
      chatId: string,
      choice: ModelChoice,
    ) => Effect.Effect<CompactionOutcome | null, ChatNotFound | ChatBusy>;
    readonly stop: (chatId: string) => Effect.Effect<void>;
    readonly markRead: (chatId: string) => Effect.Effect<void>;
    readonly delete: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Chats") {
  static readonly layer = Layer.effect(Chats)(
    Effect.gen(function* () {
      const providers = yield* ChatProviders;
      const settings = yield* Settings;
      const assets = yield* Assets;
      const store = yield* ChatStore;
      const briefs = yield* ChatBriefs;
      const compactor = yield* Compactor;
      const sessions = yield* HarnessSessions;
      const snapshotMentions = yield* makeMentionSnapshots;
      yield* store.interruptUnfinishedReplies;

      const chats = yield* SubscriptionRef.make(yield* store.list);
      const events = yield* PubSub.unbounded<{ chatId: string; event: ChatEvent }>();
      const activity = yield* PubSub.unbounded<ChatActivity>();
      const publishActivity = (chatId: string, action: ChatActivity["action"]) =>
        Effect.asVoid(PubSub.publish(activity, { chatId, action }));
      const changeChat = (chatId: string, change: Partial<Chat>) =>
        SubscriptionRef.update(chats, (list) =>
          list
            .map((chat) => (chat.id === chatId ? { ...chat, ...change } : chat))
            .toSorted((a, b) => b.updatedAt - a.updatedAt),
        );
      const replies = yield* makePendingReplies((chatId, reply) =>
        Effect.andThen(
          reply.endedAt === null
            ? Effect.void
            : changeChat(chatId, {
                updatedAt: reply.endedAt,
                lastStatus: reply.status,
                unread: endsUnread(reply),
              }),
          publishActivity(chatId, "finishReply"),
        ),
      );
      const running = yield* FiberMap.make<string>();
      const stopping = new Set<string>();
      const lock = yield* Semaphore.make(1);
      const runExclusively = <A, E>(effect: Effect.Effect<A, E>) =>
        effect.pipe(Effect.uninterruptible, Semaphore.withPermit(lock));

      const refreshChats = Effect.flatMap(store.list, (list) => SubscriptionRef.set(chats, list));

      const findChat = (chatId: string) =>
        Effect.flatMap(SubscriptionRef.get(chats), (list) => {
          const chat = list.find(({ id }) => id === chatId);
          return chat ? Effect.succeed(chat) : new ChatNotFound();
        });

      const findIdleChat = Effect.fnUntraced(function* (chatId: string) {
        const chat = yield* findChat(chatId);
        if (replies.get(chatId)?.status === "streaming") return yield* new ChatBusy();
        return chat;
      });

      const prepareChange = (chatId: string) =>
        Effect.tap(findIdleChat(chatId), () => replies.save(chatId));

      const shownKnowledge = Effect.fnUntraced(function* (
        { id: chatId, kind }: Chat,
        messages: ReadonlyArray<ChatMessage>,
        before = messages.length,
      ) {
        const earlier = new Set(messages.slice(0, before));
        const shown = (yield* compactor.shown(kind, chatId, messages)).filter((message) =>
          earlier.has(message),
        );
        const pending = yield* store.pendingKnowledge(chatId);
        return [...shown.flatMap(({ knowledge }) => knowledge), ...pending];
      });

      const readPromptImages = (history: ReadonlyArray<ChatMessage>) =>
        Effect.forEach(
          history.findLast(({ role }) => role === "user")?.imageIds ?? [],
          (assetId) => assets.readRendition(assetId, detailSize),
          { concurrency: "unbounded" },
        ).pipe(
          Effect.map((renditions) =>
            renditions.flatMap((data) => (data ? [toImageUrl(data)] : [])),
          ),
        );

      const compactionRequest = Effect.fnUntraced(function* (
        { id: chatId, kind }: Chat,
        choice: ModelChoice,
      ): Effect.fn.Return<CompactionRequest> {
        const brief = yield* briefs[kind](chatId, choice);
        return { kind, chatId, choice, brief, history: yield* store.messages(chatId) };
      });

      const publish = (chatId: string, event: ChatEvent) =>
        PubSub.publish(events, { chatId, event });

      const withLiveReply = (chatId: string, messages: ReadonlyArray<ChatMessage>) => {
        const reply = replies.get(chatId);
        return reply
          ? messages.map((message) => (message.id === reply.id ? reply : message))
          : messages;
      };

      const openChat = Effect.fnUntraced(function* (chatId: string) {
        const chat = yield* findChat(chatId);
        const { messages, hasOlder } = yield* store.page(chatId, null);
        const event: ChatEvent = {
          _tag: "Opened",
          chat,
          messages: withLiveReply(chatId, messages),
          hasOlder,
        };
        return event;
      });

      const changeThread = Effect.fnUntraced(function* (chatId: string, afterId: string | null) {
        yield* refreshChats;
        const chat = yield* findChat(chatId);
        const messages = withLiveReply(chatId, yield* store.messagesAfter(chatId, afterId));
        yield* publish(chatId, { _tag: "ThreadChanged", chat, afterId, messages });
      });

      const changeReply = (chatId: string, change: (reply: ChatMessage) => ChatMessage) =>
        Effect.suspend(() => {
          const reply = replies.get(chatId);
          if (!reply) return Effect.void;
          const message = change(reply);
          return Effect.andThen(
            replies.set(chatId, message),
            publish(chatId, { _tag: "MessageChanged", message }),
          );
        });

      const countWaits = (chatId: string, waiting: Stream.Stream<boolean>) =>
        Effect.suspend(() => {
          let since: number | null = null;
          const settle = Effect.suspend(() => {
            if (since === null) return Effect.void;
            const waitedMs = Date.now() - since;
            since = null;
            return changeReply(chatId, (reply) => ({
              ...reply,
              waitedMs: reply.waitedMs + waitedMs,
            }));
          });
          return Stream.runForEach(waiting, (isWaiting) =>
            isWaiting ? Effect.sync(() => (since ??= Date.now())) : settle,
          ).pipe(Effect.ensuring(settle));
        });

      const dropSession = (provider: ProviderId, session: string | null) =>
        session ? (providers[provider].forget?.(session) ?? Effect.void) : Effect.void;

      const forgetSession = (chatId: string, provider: ProviderId, session: string | null) =>
        Effect.andThen(dropSession(provider, session), sessions.remove(chatId, provider));

      const findResumable = Effect.fnUntraced(function* (
        chatId: string,
        provider: ProviderId,
        history: ReadonlyArray<ChatMessage>,
        instructionsHash: string,
      ) {
        const saved = yield* sessions.find(chatId, provider);
        if (!saved) return null;
        const prompt = history.findLastIndex(({ role }) => role === "user");
        const isCurrent =
          history[prompt - 1]?.id === saved.throughId &&
          saved.instructionsHash === instructionsHash;
        if (isCurrent) return saved.session;
        yield* forgetSession(chatId, provider, saved.session);
        return null;
      });

      const generate = Effect.fnUntraced(function* (
        chat: Chat,
        messageId: string,
        choice: ModelChoice,
      ) {
        const chatId = chat.id;
        const { provider, model, effort } = choice;
        const turnedOff = yield* settings.get(turnedOffProviders[chat.kind]);
        if (!canUse(chat.kind, provider, turnedOff)) {
          return yield* new ReplyError({
            reason: "unavailable",
            message: `This chat can’t use ${providers[provider].name}. Choose another model.`,
          });
        }
        const request = yield* compactionRequest(chat, choice);
        const { brief, history } = request;
        const { tools } = brief;
        const prepare = compactor.prepare(request, (step) =>
          brief.showsCompactionInReply
            ? changeReply(chatId, (reply) => withCompaction(reply, step))
            : Effect.void,
        );
        const promptImages = yield* readPromptImages(history);

        const seed = Effect.gen(function* () {
          const compacted = yield* prepare;
          const recalled = brief.recall ? yield* brief.recall(history, compacted) : null;
          return buildConversation(brief, compacted, recalled, promptImages);
        });

        const conversation = buildConversation(brief, uncompacted(history), null, promptImages);
        const instructionsHash = hashInstructions(conversation.instructions);
        const resume = yield* findResumable(chatId, provider, history, instructionsHash);
        let latest = resume;
        const saveSession = (session: string) =>
          Effect.andThen(
            Effect.sync(() => (latest = session)),
            sessions.save(chatId, provider, { session, throughId: messageId, instructionsHash }),
          );

        const replying = providers[provider]
          .reply({
            purpose: "reply",
            chatId,
            messageId,
            model,
            effort,
            ...conversation,
            toolServer: tools?.server,
            session: { seed, resume },
          })
          .pipe(
            Stream.tap((event) =>
              event._tag === "Saved" ? saveSession(event.session) : Effect.void,
            ),
            Stream.filter(isShown),
            Stream.groupedWithin(maxEventsPerUpdate, updateInterval),
            Stream.runForEach((events) =>
              changeReply(chatId, (reply) => events.reduce(addEvent, reply)),
            ),
          );
        const approvals = tools?.approvals;
        yield* Effect.gen(function* () {
          yield* approvals
            ? Effect.forkScoped(countWaits(chatId, approvals.waiting(chatId))).pipe(
                Effect.andThen(replying),
                Effect.scoped,
                Effect.ensuring(approvals.cancel(chatId)),
              )
            : replying;
          if (!replies.get(chatId)?.text.trim()) {
            return yield* new ReplyError({
              reason: "other",
              message: "The model didn’t write a reply.",
            });
          }
        }).pipe(Effect.onError(() => forgetSession(chatId, provider, latest)));
      });

      const startReply = (chat: Chat, reply: ChatMessage, choice: ModelChoice) =>
        Effect.andThen(
          replies.set(chat.id, reply),
          FiberMap.run(
            running,
            chat.id,
            generate(chat, reply.id, choice).pipe(
              Effect.onExit((exit) =>
                changeReply(chat.id, (latest) => ({
                  ...closeThought(latest),
                  ...getOutcome(exit, stopping.has(chat.id)),
                  endedAt: Date.now(),
                })),
              ),
              Effect.catchCause((cause) =>
                Cause.hasDies(cause) ? Effect.logError("A reply crashed", cause) : Effect.void,
              ),
            ),
          ),
        );

      return Chats.of({
        changes: (kind) =>
          SubscriptionRef.changes(chats).pipe(
            Stream.map((list) => list.filter((chat) => chat.kind === kind)),
          ),
        replying: replies.replying,
        activity: Stream.fromPubSub(activity),
        refresh: runExclusively(refreshChats),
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
        loadOlder: Effect.fnUntraced(function* (chatId, beforeId) {
          yield* findChat(chatId);
          const page = yield* store.page(chatId, beforeId);
          yield* publish(chatId, { _tag: "OlderMessagesLoaded", beforeId, ...page });
        }),
        send: Effect.fnUntraced(function* (chatId, { text, imageIds, choice }) {
          const chat = yield* prepareChange(chatId);
          const reply = createReply();
          const shown = yield* shownKnowledge(chat, yield* store.messages(chatId));
          const prompt = createPrompt(text, imageIds ?? [], yield* snapshotMentions(text, shown));
          const afterId = yield* store.append(chatId, [prompt, reply], choice);
          yield* changeThread(chatId, afterId);
          yield* startReply(chat, reply, choice);
          yield* publishActivity(chatId, "send");
        }, runExclusively),
        edit: Effect.fnUntraced(function* (chatId, messageId, text) {
          const chat = yield* prepareChange(chatId);
          const messages = yield* store.messages(chatId);
          const index = messages.findIndex(({ id }) => id === messageId);
          const edited = messages[index];
          const added =
            edited?.role === "user"
              ? yield* snapshotMentions(
                  text,
                  yield* shownKnowledge(chat, messages, index),
                  [...edited.knowledge, ...edited.reusedKnowledge].map(
                    ({ documentId }) => documentId,
                  ),
                )
              : { knowledge: [], reusedKnowledge: [] };
          yield* store.editMessage(chatId, messageId, text, added);
          yield* compactor.forgetCovering(chatId, messageId);
          const message = yield* store.message(chatId, messageId);
          if (message) yield* publish(chatId, { _tag: "MessageChanged", message });
          yield* publishActivity(chatId, "edit");
        }, runExclusively),
        deleteMessages: Effect.fnUntraced(function* (chatId, firstId, lastId) {
          yield* prepareChange(chatId);
          const afterId = yield* store.deleteMessages(chatId, firstId, lastId);
          yield* changeThread(chatId, afterId);
          yield* publishActivity(chatId, "delete");
        }, runExclusively),
        regenerate: Effect.fnUntraced(function* (chatId, choice) {
          const chat = yield* prepareChange(chatId);
          const { afterId, reply } = yield* store.addReply(chatId, createReply(), choice);
          yield* changeThread(chatId, afterId);
          yield* startReply(chat, reply, choice);
          yield* publishActivity(chatId, "regenerate");
        }, runExclusively),
        selectVersion: Effect.fnUntraced(function* (chatId, messageId) {
          yield* prepareChange(chatId);
          const afterId = yield* store.selectVersion(chatId, messageId);
          yield* changeThread(chatId, afterId);
          yield* publishActivity(chatId, "selectVersion");
        }, runExclusively),
        offerCompaction: (chatId, choice) =>
          findChat(chatId).pipe(
            Effect.flatMap((chat) => compactionRequest(chat, choice)),
            Effect.flatMap(compactor.offer),
          ),
        compact: (chatId, choice) =>
          findIdleChat(chatId).pipe(
            Effect.flatMap((chat) => compactionRequest(chat, choice)),
            Effect.flatMap(compactor.compact),
          ),
        stop: (chatId) =>
          Effect.sync(() => stopping.add(chatId)).pipe(
            Effect.andThen(FiberMap.remove(running, chatId)),
            Effect.ensuring(Effect.sync(() => stopping.delete(chatId))),
            Semaphore.withPermit(lock),
          ),
        markRead: (chatId) =>
          Effect.andThen(store.markRead(chatId), changeChat(chatId, { unread: false })),
        delete: Effect.fnUntraced(function* (chatIds) {
          yield* Effect.forEach(chatIds, (chatId) => FiberMap.remove(running, chatId), {
            concurrency: "unbounded",
            discard: true,
          });
          const saved = yield* sessions.ofChats(chatIds);
          yield* Effect.forEach(saved, ({ provider, session }) => dropSession(provider, session), {
            discard: true,
          });
          yield* store.delete(chatIds);
          yield* refreshChats;
        }, runExclusively),
      });
    }),
  );
}

import { randomUUID } from "node:crypto";
import { Context, Effect, Exit, FiberSet, Layer, PubSub, Result, Semaphore, Stream } from "effect";
import { canUse, type ChatKind, type ChatMessage } from "#bridge/chats.ts";
import {
  type CompactionActivity,
  type CompactionOutcome,
  compactionSettings,
  type CompactionTrigger,
  defaultInstructions,
} from "#bridge/compaction.ts";
import { type ModelChoice, providerKinds } from "#bridge/providers.ts";
import type { CompactionStep } from "#bridge/steps.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { makeTokenCounter, type TokenCounter } from "#main/chats/count-tokens.ts";
import { CompactionStore } from "#main/compaction/compaction-store.ts";
import {
  isWorthOffering,
  makeBudget,
  type Plan,
  planCompaction,
  splitForSummary,
} from "#main/compaction/plan-compaction.ts";
import { summarize } from "#main/compaction/summarize.ts";
import { ChatProviders, findModel } from "#main/providers/chat-provider.ts";
import { TurnedOffProvidersStore } from "#main/providers/turned-off-providers.ts";
import { Settings } from "#main/settings/settings.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const summaryInputShare = 0.5;
const minChunkTokens = 4_000;
const cacheExpiryMs = 60 * 60 * 1000;

export interface CompactionRequest {
  readonly kind: ChatKind;
  readonly chatId: string;
  readonly choice: ModelChoice;
  readonly brief: ChatBrief;
  readonly history: ReadonlyArray<ChatMessage>;
}

export interface CompactedHistory {
  readonly summary: string | null;
  readonly history: ReadonlyArray<ChatMessage>;
}

export function uncompacted(history: ReadonlyArray<ChatMessage>): CompactedHistory {
  return { summary: null, history: history.filter(({ text }) => text !== "") };
}

function sizeOf(count: TokenCounter, briefTokens: number, { summary, history }: CompactedHistory) {
  return briefTokens + count.text(summary ?? "") + count.messages(history);
}

export class Compactor extends Context.Service<
  Compactor,
  {
    readonly prepare: (
      request: CompactionRequest,
      report: (step: CompactionStep) => Effect.Effect<void>,
    ) => Effect.Effect<CompactedHistory>;
    readonly compact: (request: CompactionRequest) => Effect.Effect<CompactionOutcome | null>;
    readonly offer: (request: CompactionRequest) => Effect.Effect<number | null>;
    readonly dismissOffer: (chatId: string) => Effect.Effect<void>;
    readonly activity: (chatId: string) => Stream.Stream<CompactionActivity>;
    readonly edit: (chatId: string, throughId: string, summary: string) => Effect.Effect<void>;
    readonly undo: (chatId: string, throughId: string) => Effect.Effect<void>;
    readonly forgetCovering: (chatId: string, messageId: string) => Effect.Effect<void>;
    readonly shown: (
      kind: ChatKind,
      chatId: string,
      history: ReadonlyArray<ChatMessage>,
    ) => Effect.Effect<ReadonlyArray<ChatMessage>>;
  }
>()("@jaquelene/desktop/Compactor") {
  static readonly layer = Layer.effect(Compactor)(
    Effect.gen(function* () {
      const providers = yield* ChatProviders;
      const store = yield* CompactionStore;
      const appSettings = yield* Settings;
      const turnedOffProviders = yield* TurnedOffProvidersStore;
      const usageStore = yield* UsageStore;
      const locks = new Map<string, Semaphore.Semaphore>();
      const forgetting = yield* FiberSet.make();
      const running = new Set<string>();
      const dismissedAt = new Map<string, number>();
      const activities = yield* PubSub.unbounded<{
        chatId: string;
        activity: CompactionActivity;
      }>();
      const publish = (chatId: string, activity: CompactionActivity) =>
        PubSub.publish(activities, { chatId, activity });

      const exclusively = <A>(chatId: string, effect: Effect.Effect<A>) =>
        Effect.suspend(() => {
          const lock = locks.get(chatId) ?? Semaphore.makeUnsafe(1);
          locks.set(chatId, lock);
          return Semaphore.withPermit(lock, effect);
        });

      const contextLengthOf = (choice: ModelChoice) =>
        Effect.map(findModel(providers, choice), (found) => found?.contextLength ?? null);

      const counterFor = (chatId: string, choice: ModelChoice) =>
        Effect.map(usageStore.charactersPerToken(chatId, choice), makeTokenCounter);

      const resume = Effect.fnUntraced(function* (
        chatId: string,
        written: ReadonlyArray<ChatMessage>,
      ): Effect.fn.Return<CompactedHistory> {
        const latest = yield* store.latest(chatId);
        const index = written.findIndex(({ id }) => id === latest?.throughId);
        return latest && index !== -1
          ? { summary: latest.summary, history: written.slice(index + 1) }
          : { summary: null, history: written };
      });

      const resumeFor = Effect.fnUntraced(function* (
        kind: ChatKind,
        chatId: string,
        history: ReadonlyArray<ChatMessage>,
      ) {
        const read = yield* appSettings.read;
        const kindSettings = compactionSettings[kind];
        const settings = {
          enabled: read(kindSettings.enabled),
          threshold: read(kindSettings.threshold),
          recent: read(kindSettings.recent),
          model: read(kindSettings.model),
          instructions: read(kindSettings.instructions),
        };
        const written = uncompacted(history);
        const resumed = settings.enabled ? yield* resume(chatId, written.history) : written;
        return { settings, written, resumed };
      });

      const load = Effect.fnUntraced(function* ({
        kind,
        chatId,
        choice,
        brief,
        history,
      }: CompactionRequest) {
        const { settings, written, resumed } = yield* resumeFor(kind, chatId, history);
        const budget = makeBudget(
          yield* contextLengthOf(choice),
          settings.threshold,
          settings.recent,
        );
        const count = yield* counterFor(chatId, choice);
        const briefTokens = count.text(
          brief.instructions,
          ...(brief.tools ? [JSON.stringify(brief.tools.server.definitions)] : []),
        );
        const plan = (force: boolean) =>
          settings.enabled
            ? planCompaction(
                budget,
                count,
                briefTokens + count.text(resumed.summary ?? ""),
                resumed.history,
                force,
              )
            : null;
        const covered = written.history.length - resumed.history.length;
        return { settings, resumed, budget, count, briefTokens, covered, plan };
      });

      type Loaded = Effect.Success<ReturnType<typeof load>>;

      const fold = Effect.fnUntraced(function* (
        { kind, chatId, choice, brief }: CompactionRequest,
        { settings, resumed, budget, count, briefTokens, covered }: Loaded,
        plan: Plan,
        trigger: CompactionTrigger,
      ) {
        const turnedOff = yield* turnedOffProviders.get;
        const summaryChoice =
          settings.model && canUse(kind, settings.model.provider, turnedOff)
            ? settings.model
            : choice;
        const summaryWindow = (yield* contextLengthOf(summaryChoice)) ?? budget.window;
        const summaryCount = yield* counterFor(chatId, summaryChoice);
        const chunkTokens = Math.max(
          minChunkTokens,
          Math.floor(summaryWindow * summaryInputShare) -
            summaryCount.text(brief.instructions) -
            budget.summaryTokens,
        );

        const runId = randomUUID();
        let summary = resumed.summary;
        let folded = 0;
        let failed = false;
        let savedThroughId: string | null = null;
        const progress = () => ({
          summary,
          history: [...plan.fold.slice(folded), ...plan.keep],
        });
        for (const chunk of splitForSummary(summaryCount, plan.fold, chunkTokens)) {
          const result = yield* Effect.result(
            summarize({
              provider: providers[summaryChoice.provider],
              choice: summaryChoice,
              chatId,
              runId,
              instructions: settings.instructions ?? defaultInstructions[kind],
              setup: brief.instructions,
              previous: summary,
              messages: chunk,
              maxTokens: budget.summaryTokens,
              replaceLinks: brief.replaceLinks,
            }),
          );
          const through = chunk.at(-1);
          if (Result.isFailure(result) || result.success === "" || !through) {
            failed = true;
            break;
          }
          summary = result.success;
          folded += chunk.length;
          yield* store.save(chatId, {
            throughId: through.id,
            summary,
            createdAt: Date.now(),
            trigger,
            covered: covered + folded,
            tokensBefore: plan.before,
            tokensAfter: sizeOf(count, briefTokens, progress()),
            provider: summaryChoice.provider,
            model: summaryChoice.model,
            runId,
          });
          if (savedThroughId) yield* store.remove(chatId, savedThroughId);
          savedThroughId = through.id;
        }

        const partial = progress();
        const compacted =
          sizeOf(count, briefTokens, partial) > budget.window
            ? { summary, history: plan.keep }
            : partial;
        const outcome: CompactionOutcome = {
          status: failed ? "failed" : "done",
          before: plan.before,
          after: sizeOf(count, briefTokens, compacted),
        };
        return { compacted, outcome };
      });

      const tracked = <A extends { readonly outcome: CompactionOutcome }>(
        chatId: string,
        effect: Effect.Effect<A>,
      ) =>
        Effect.sync(() => running.add(chatId)).pipe(
          Effect.andThen(publish(chatId, { _tag: "Running" })),
          Effect.andThen(effect),
          Effect.onExit((exit) =>
            Effect.sync(() => running.delete(chatId)).pipe(
              Effect.andThen(
                publish(
                  chatId,
                  Exit.isSuccess(exit)
                    ? { _tag: "Finished", outcome: exit.value.outcome }
                    : { _tag: "Idle" },
                ),
              ),
            ),
          ),
        );

      const prepare = (
        request: CompactionRequest,
        report: (step: CompactionStep) => Effect.Effect<void>,
      ) =>
        exclusively(
          request.chatId,
          Effect.gen(function* () {
            const loaded = yield* load(request);
            const plan = loaded.plan(false);
            if (!plan) return loaded.resumed;
            const step: CompactionStep = {
              _tag: "Compaction",
              status: "running",
              startedAt: Date.now(),
              tookMs: null,
              before: plan.before,
              after: null,
            };
            yield* report(step);
            const { compacted, outcome } = yield* tracked(
              request.chatId,
              fold(request, loaded, plan, "auto"),
            );
            yield* report({ ...step, ...outcome, tookMs: Date.now() - step.startedAt });
            return compacted;
          }),
        );

      const keepsOwnContext = ({ choice }: CompactionRequest) =>
        providerKinds[choice.provider] === "harness";

      const compact = (request: CompactionRequest) =>
        exclusively(
          request.chatId,
          Effect.gen(function* () {
            if (keepsOwnContext(request)) return null;
            const loaded = yield* load(request);
            const plan = loaded.plan(true);
            if (!plan) return null;
            const { outcome } = yield* tracked(
              request.chatId,
              fold(request, loaded, plan, "manual"),
            );
            return outcome;
          }),
        );

      const offer = Effect.fnUntraced(function* (request: CompactionRequest) {
        if (keepsOwnContext(request)) return null;
        const loaded = yield* load(request);
        const tokens = sizeOf(loaded.count, loaded.briefTokens, loaded.resumed);
        if (!isWorthOffering(loaded.budget, tokens)) return null;
        const lastReplyAt = yield* usageStore.lastReplyAt(request.chatId);
        const activeAt = Math.max(lastReplyAt ?? 0, dismissedAt.get(request.chatId) ?? 0);
        if (Date.now() - activeAt < cacheExpiryMs) return null;
        return loaded.plan(true) ? tokens : null;
      });

      const forgetCovering = (chatId: string, messageId: string) =>
        Effect.asVoid(
          FiberSet.run(forgetting, exclusively(chatId, store.forgetCovering(chatId, messageId))),
        );

      const activity = (chatId: string) =>
        Stream.unwrap(
          Effect.gen(function* () {
            const subscription = yield* PubSub.subscribe(activities);
            const current: CompactionActivity = { _tag: running.has(chatId) ? "Running" : "Idle" };
            return Stream.concat(
              Stream.succeed(current),
              Stream.fromSubscription(subscription).pipe(
                Stream.filter((change) => change.chatId === chatId),
                Stream.map((change) => change.activity),
              ),
            );
          }),
        );

      return Compactor.of({
        prepare,
        compact,
        offer,
        dismissOffer: (chatId) => Effect.sync(() => dismissedAt.set(chatId, Date.now())),
        activity,
        edit: (chatId, throughId, summary) =>
          exclusively(chatId, store.rewrite(chatId, throughId, summary)),
        undo: (chatId, throughId) => exclusively(chatId, store.remove(chatId, throughId)),
        forgetCovering,
        shown: (kind, chatId, history) =>
          Effect.map(resumeFor(kind, chatId, history), ({ resumed }) => resumed.history),
      });
    }),
  );
}

import { Context, Effect, Layer, Option, Result, Stream } from "effect";
import type { ChatKind, ChatMessage } from "#bridge/chats.ts";
import { defaultInstructions } from "#bridge/compaction.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { CompactionStep } from "#bridge/steps.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import { CompactionSettingsStore } from "#main/compaction/compaction-settings.ts";
import { CompactionStore } from "#main/compaction/compaction-store.ts";
import {
  countTokens,
  makeBudget,
  planCompaction,
  splitForSummary,
} from "#main/compaction/plan-compaction.ts";
import { summarize } from "#main/compaction/summarize.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";

const summaryInputShare = 0.5;
const minChunkTokens = 4_000;

export interface CompactionRequest {
  readonly kind: ChatKind;
  readonly chatId: string;
  readonly messageId: string;
  readonly choice: ModelChoice;
  readonly context: ChatContext;
  readonly history: ReadonlyArray<ChatMessage>;
  readonly report: (step: CompactionStep) => Effect.Effect<void>;
}

export interface CompactedHistory {
  readonly summary: string | null;
  readonly history: ReadonlyArray<ChatMessage>;
}

function sizeOf(backgroundTokens: number, { summary, history }: CompactedHistory) {
  return backgroundTokens + countTokens(summary ?? "", ...history.map(({ text }) => text));
}

export class Compactor extends Context.Service<
  Compactor,
  {
    readonly prepare: (request: CompactionRequest) => Effect.Effect<CompactedHistory>;
    readonly forgetCovering: (messageId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Compactor") {
  static readonly layer = Layer.effect(Compactor)(
    Effect.gen(function* () {
      const providers = yield* ChatProviders;
      const store = yield* CompactionStore;
      const settingsStore = yield* CompactionSettingsStore;

      const contextLengthOf = ({ provider, model }: ModelChoice) =>
        Effect.map(Stream.runHead(providers[provider].models), (state) => {
          const models = Option.getOrUndefined(state);
          if (models?._tag !== "Ready") return null;
          return models.models.find(({ id }) => id === model)?.contextLength ?? null;
        });

      const resume = Effect.fnUntraced(function* (
        chatId: string,
        written: ChatMessage[],
      ): Effect.fn.Return<CompactedHistory> {
        const latest = yield* store.latest(chatId);
        const index = written.findIndex(({ id }) => id === latest?.throughId);
        return latest && index !== -1
          ? { summary: latest.summary, history: written.slice(index + 1) }
          : { summary: null, history: written };
      });

      const prepare = Effect.fnUntraced(function* ({
        kind,
        chatId,
        messageId,
        choice,
        context,
        history,
        report,
      }: CompactionRequest) {
        const written = history.filter(({ text }) => text !== "");
        const settings = yield* settingsStore.get;
        if (!settings.enabled) return { summary: null, history: written };

        const resumed = yield* resume(chatId, written);
        const budget = makeBudget(
          yield* contextLengthOf(choice),
          settings.threshold,
          settings.recent,
        );
        const backgroundTokens = countTokens(context.background);
        const plan = planCompaction(
          budget,
          backgroundTokens + countTokens(resumed.summary ?? ""),
          resumed.history,
        );
        if (!plan) return resumed;

        const summaryChoice = settings.model ?? choice;
        const summaryWindow = (yield* contextLengthOf(summaryChoice)) ?? budget.window;
        const chunkTokens = Math.max(
          minChunkTokens,
          Math.floor(summaryWindow * summaryInputShare) - backgroundTokens - budget.summaryTokens,
        );
        const startedAt = Date.now();
        const step: CompactionStep = {
          _tag: "Compaction",
          status: "running",
          startedAt,
          tookMs: null,
          before: plan.before,
          after: null,
        };
        yield* report(step);

        let summary = resumed.summary;
        let folded = 0;
        let failed = false;
        for (const chunk of splitForSummary(plan.fold, chunkTokens)) {
          const result = yield* Effect.result(
            summarize({
              provider: providers[summaryChoice.provider],
              choice: summaryChoice,
              chatId,
              messageId,
              instructions: settings.instructions[kind] ?? defaultInstructions[kind],
              background: context.background,
              previous: summary,
              messages: chunk,
              maxTokens: budget.summaryTokens,
              replaceLinks: context.replaceLinks,
            }),
          );
          const through = chunk.at(-1);
          if (Result.isFailure(result) || result.success === "" || !through) {
            failed = true;
            break;
          }
          summary = result.success;
          folded += chunk.length;
          yield* store.save({ throughId: through.id, summary });
        }

        const partial = { summary, history: [...plan.fold.slice(folded), ...plan.keep] };
        const compacted =
          sizeOf(backgroundTokens, partial) > budget.window
            ? { summary, history: plan.keep }
            : partial;
        yield* report({
          ...step,
          status: failed ? "failed" : "done",
          tookMs: Date.now() - startedAt,
          after: sizeOf(backgroundTokens, compacted),
        });
        return compacted;
      });

      return Compactor.of({ prepare, forgetCovering: store.forgetCovering });
    }),
  );
}

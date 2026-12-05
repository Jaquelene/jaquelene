import { Context, Effect, Layer } from "effect";
import type { ChatKind, ChatMessage } from "#bridge/chats.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { type RecallAmount, recallSettings } from "#bridge/recall.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { makeTokenCounter } from "#main/chats/count-tokens.ts";
import { formatTranscript } from "#main/chats/format-transcript.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import { pickPassages, toSearchQuery } from "#main/recall/pick-passages.ts";
import { Settings } from "#main/settings/settings.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const maxHits = 40;
const passageSeparator = "\n\n---\n\n";

const recallTokens: Record<RecallAmount, number> = {
  small: 1_500,
  medium: 3_000,
  large: 6_000,
};

export interface RecallRequest {
  readonly kind: ChatKind;
  readonly chatId: string;
  readonly choice: ModelChoice;
  readonly brief: ChatBrief;
  readonly history: ReadonlyArray<ChatMessage>;
  readonly compacted: CompactedHistory;
}

export class Recaller extends Context.Service<
  Recaller,
  { readonly recall: (request: RecallRequest) => Effect.Effect<string | null> }
>()("@jaquelene/desktop/Recaller") {
  static readonly layer = Layer.effect(Recaller)(
    Effect.gen(function* () {
      const chatStore = yield* ChatStore;
      const appSettings = yield* Settings;
      const usageStore = yield* UsageStore;

      const recall = Effect.fnUntraced(function* ({
        kind,
        chatId,
        choice,
        brief,
        history,
        compacted,
      }: RecallRequest) {
        const read = yield* appSettings.read;
        const kindSettings = recallSettings[kind];
        if (!read(kindSettings.enabled) || compacted.summary === null) return null;
        const sent = new Set(compacted.history.map(({ id }) => id));
        const omitted = history.filter(({ id, text }) => text !== "" && !sent.has(id));
        const latest = (role: ChatMessage["role"]) =>
          compacted.history.findLast((message) => message.role === role)?.text ?? "";
        const query = toSearchQuery([latest("user"), latest("assistant")]);
        if (omitted.length === 0 || !query) return null;

        const hits = yield* chatStore.searchMessages(
          query,
          omitted.map(({ id }) => id),
          maxHits,
        );
        const passages = pickPassages(
          makeTokenCounter(yield* usageStore.charactersPerToken(chatId, choice)),
          omitted,
          hits,
          recallTokens[read(kindSettings.amount)],
        );
        return passages.length === 0
          ? null
          : passages
              .map((passage) => formatTranscript(passage, brief.replaceLinks))
              .join(passageSeparator);
      });

      return Recaller.of({ recall });
    }),
  );
}

import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { ChatKind, ChatMessage } from "#bridge/chats.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { RecallAmount } from "#bridge/recall.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { makeTokenCounter } from "#main/chats/count-tokens.ts";
import { formatTranscript } from "#main/chats/format-transcript.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import { pickPassages, toSearchQuery } from "#main/recall/pick-passages.ts";
import { RecallSettingsStore } from "#main/recall/recall-settings.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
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
      const sql = yield* SqlClient.SqlClient;
      const settingsStore = yield* RecallSettingsStore;
      const usageStore = yield* UsageStore;

      const decodeHits = decodeRows(Schema.Struct({ id: Schema.String }));
      const search = ({ query, ids }: { query: string; ids: string }) =>
        sql`
          SELECT messages.id
          FROM message_search
          JOIN messages ON messages.rowid = message_search.rowid
          WHERE message_search MATCH ${query}
            AND messages.id IN (SELECT value FROM json_each(${ids}))
          ORDER BY bm25(message_search)
          LIMIT ${maxHits}
        `.pipe(decodeHits);

      const recall = Effect.fnUntraced(function* ({
        kind,
        chatId,
        choice,
        brief,
        history,
        compacted,
      }: RecallRequest) {
        const settings = yield* settingsStore[kind].get;
        if (!settings.enabled || compacted.summary === null) return null;
        const sent = new Set(compacted.history.map(({ id }) => id));
        const omitted = history.filter(({ id, text }) => text !== "" && !sent.has(id));
        const latest = (role: ChatMessage["role"]) =>
          compacted.history.findLast((message) => message.role === role)?.text ?? "";
        const query = toSearchQuery([latest("user"), latest("assistant")]);
        if (omitted.length === 0 || !query) return null;

        const hits = yield* search({
          query,
          ids: JSON.stringify(omitted.map(({ id }) => id)),
        }).pipe(runQuery);
        const passages = pickPassages(
          makeTokenCounter(yield* usageStore.charactersPerToken(chatId, choice)),
          omitted,
          hits.map(({ id }) => id),
          recallTokens[settings.amount],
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

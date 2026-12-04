import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { ChatKind, ChatMessage } from "#bridge/chats.ts";
import type { RecallAmount } from "#bridge/recall.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import { formatTranscript } from "#main/chats/format-transcript.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import { pickPassages, toSearchQuery } from "#main/recall/pick-passages.ts";
import { RecallSettingsStore } from "#main/recall/recall-settings.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { SqlSchema } from "#main/storage/sql-schema.ts";

const maxHits = 40;
const passageSeparator = "\n\n---\n\n";

const recallTokens: Record<RecallAmount, number> = {
  small: 1_500,
  medium: 3_000,
  large: 6_000,
};

const SearchRequest = Schema.Struct({ query: Schema.String, ids: Schema.String });

export interface RecallRequest {
  readonly kind: ChatKind;
  readonly context: ChatContext;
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

      const search = SqlSchema.findAll({
        Request: SearchRequest,
        Result: Schema.Struct({ id: Schema.String }),
        execute: ({ query, ids }) => sql`
          SELECT messages.id
          FROM message_search
          JOIN messages ON messages.rowid = message_search.rowid
          WHERE message_search MATCH ${query}
            AND messages.id IN (SELECT value FROM json_each(${ids}))
          ORDER BY bm25(message_search)
          LIMIT ${maxHits}
        `,
      });

      const recall = Effect.fnUntraced(function* ({
        kind,
        context,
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
          omitted,
          hits.map(({ id }) => id),
          recallTokens[settings.amount],
        );
        return passages.length === 0
          ? null
          : passages
              .map((passage) => formatTranscript(passage, context.replaceLinks))
              .join(passageSeparator);
      });

      return Recaller.of({ recall });
    }),
  );
}

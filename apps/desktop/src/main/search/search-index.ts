import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { SearchKind, type SearchResult } from "#bridge/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const resultLimit = 50;
const snippetTokens = 12;
const matchStart = "\u0002";
const matchEnd = "\u0003";
const termPattern = /[\p{L}\p{M}\p{N}]+/gu;

const Hit = Schema.Struct({
  kind: SearchKind,
  id: Schema.String,
  title: Schema.String,
  snippet: Schema.String,
});

function toMatchQuery(query: string) {
  const terms = Array.from(query.matchAll(termPattern), ([term]) => `"${term}"*`);
  return terms.length === 0 ? null : terms.join(" ");
}

function toSnippet(snippet: string) {
  if (!snippet.includes(matchStart)) return null;
  return snippet.replaceAll(matchStart, "").replaceAll(matchEnd, "").replace(/\s+/g, " ").trim();
}

export class SearchIndex extends Context.Service<
  SearchIndex,
  { readonly search: (query: string) => Effect.Effect<ReadonlyArray<SearchResult>> }
>()("@jaquelene/desktop/SearchIndex") {
  static readonly layer = Layer.effect(SearchIndex)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const decodeHits = decodeRows(Hit);

      const findHits = (match: string) =>
        sql`
          SELECT
            search_entries.kind, search_entries.id, search_index.title,
            snippet(search_index, 1, ${matchStart}, ${matchEnd}, '…', ${snippetTokens}) AS snippet
          FROM search_index
          JOIN search_entries ON search_entries.key = search_index.rowid
          WHERE search_index MATCH ${match}
          ORDER BY bm25(search_index, 8.0, 1.0)
          LIMIT ${resultLimit}
        `.pipe(decodeHits);

      return SearchIndex.of({
        search: (query) => {
          const match = toMatchQuery(query);
          if (match === null) return Effect.succeed([]);
          return findHits(match).pipe(
            Effect.map((hits) => hits.map((hit) => ({ ...hit, snippet: toSnippet(hit.snippet) }))),
            runQuery,
          );
        },
      });
    }),
  );
}

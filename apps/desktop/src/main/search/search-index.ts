import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { SearchKind, SearchResult } from "#bridge/search-index.ts";
import { toMatchQuery } from "#main/search/match-query.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const defaultLimit = 50;
const defaultSnippetTokens = 12;
const titleWeight = 8;
const bodyWeight = 1;
const matchStart = "\u0002";
const matchEnd = "\u0003";

export interface SearchEntry {
  readonly kind: SearchKind;
  readonly id: string;
  readonly title: string;
  readonly body: string;
}

export interface SearchOptions {
  readonly kinds?: ReadonlyArray<SearchKind>;
  readonly limit?: number;
  readonly snippetTokens?: number;
}

const Hit = Schema.Struct({ ...SearchResult.fields, snippet: Schema.String });

function toSnippet(snippet: string) {
  return snippet.includes(matchStart)
    ? snippet.replaceAll(matchStart, "").replaceAll(matchEnd, "")
    : null;
}

export class SearchIndex extends Context.Service<
  SearchIndex,
  {
    readonly search: (
      query: string,
      options?: SearchOptions,
    ) => Effect.Effect<ReadonlyArray<SearchResult>>;
    readonly index: (entry: SearchEntry) => Effect.Effect<void, SqlError.SqlError>;
    readonly retitle: (id: string, title: string) => Effect.Effect<void, SqlError.SqlError>;
    readonly remove: (ids: ReadonlyArray<string>) => Effect.Effect<void, SqlError.SqlError>;
  }
>()("@jaquelene/desktop/SearchIndex") {
  static readonly layer = Layer.effect(SearchIndex)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const decodeHits = decodeRows(Hit);

      const findHits = (
        match: string,
        {
          kinds = SearchKind.literals,
          limit = defaultLimit,
          snippetTokens = defaultSnippetTokens,
        }: SearchOptions,
      ) =>
        sql`
          SELECT
            search_entries.kind, search_entries.id, search_index.title,
            snippet(search_index, 1, ${matchStart}, ${matchEnd}, '…', ${snippetTokens}) AS snippet
          FROM search_index
          JOIN search_entries ON search_entries.key = search_index.rowid
          WHERE search_index MATCH ${match}
            AND search_entries.kind IN (SELECT value FROM json_each(${JSON.stringify(kinds)}))
          ORDER BY bm25(search_index, ${titleWeight}, ${bodyWeight})
          LIMIT ${limit}
        `.pipe(decodeHits);

      return SearchIndex.of({
        search: (query, options = {}) => {
          const match = toMatchQuery(query);
          if (match === null) return Effect.succeed([]);
          return findHits(match, options).pipe(
            Effect.map((hits) => hits.map((hit) => ({ ...hit, snippet: toSnippet(hit.snippet) }))),
            runQuery,
          );
        },
        index: ({ kind, id, title, body }) =>
          Effect.andThen(
            sql`INSERT INTO search_entries (id, kind) VALUES (${id}, ${kind}) ON CONFLICT (id) DO NOTHING`,
            sql`
              INSERT OR REPLACE INTO search_index (rowid, title, body)
              SELECT key, ${title}, ${body} FROM search_entries WHERE id = ${id}
            `,
          ).pipe(Effect.asVoid),
        retitle: (id, title) =>
          sql`
            UPDATE search_index SET title = ${title}
            WHERE rowid = (SELECT key FROM search_entries WHERE id = ${id})
          `.pipe(Effect.asVoid),
        remove: (ids) =>
          Effect.andThen(
            sql`
              DELETE FROM search_index
              WHERE rowid IN (SELECT key FROM search_entries WHERE ${sql.in("id", ids)})
            `,
            sql`DELETE FROM search_entries WHERE ${sql.in("id", ids)}`,
          ).pipe(Effect.asVoid),
      });
    }),
  );
}

import { toPlainText } from "@jaquelene/markdown/plain-text";
import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { Document, DocumentSummary, documentUrlPrefix, ListedDocument } from "#bridge/documents.ts";
import { type SearchEntry, SearchIndex } from "#main/search/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";
import { maxMatches, snippetLead, snippetLength } from "#main/tools/tool-text.ts";

export const DocumentMatch = Schema.Struct({
  ...DocumentSummary.fields,
  snippet: Schema.String,
});
export type DocumentMatch = typeof DocumentMatch.Type;

export function documentSearchEntry({ id, name, text }: Document): SearchEntry {
  return { kind: "document", id, title: name, body: toPlainText(text) };
}

export class DocumentStore extends Context.Service<
  DocumentStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<ListedDocument>>;
    readonly changes: Stream.Stream<ReadonlyArray<ListedDocument>>;
    readonly get: (id: string) => Effect.Effect<Document | null>;
    readonly search: (query: string) => Effect.Effect<ReadonlyArray<DocumentMatch>>;
    readonly create: (document: Document) => Effect.Effect<void>;
    readonly save: (document: Document) => Effect.Effect<void>;
    readonly countLinkingDocuments: (documentIds: ReadonlyArray<string>) => Effect.Effect<number>;
    readonly delete: (documentIds: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly move: (
      documentIds: ReadonlyArray<string>,
      folder: string | null,
    ) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DocumentStore") {
  static readonly layer = Layer.effect(DocumentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;
      const searchIndex = yield* SearchIndex;
      const changeCount = yield* SubscriptionRef.make(0);

      const decodeSummaries = decodeRows(ListedDocument);
      const findSummaries =
        sql`SELECT id, name, folder FROM documents ORDER BY updated_at DESC`.pipe(decodeSummaries);

      const decodeMatches = decodeRows(DocumentMatch);
      const findMatches = (query: string) => {
        const pattern = `%${query.replace(/[!%_]/g, "!$&")}%`;
        return sql`
          SELECT
            id, name,
            substr(
              text, max(1, instr(lower(text), lower(${query})) - ${snippetLead}), ${snippetLength}
            ) AS snippet
          FROM documents
          WHERE name LIKE ${pattern} ESCAPE '!' OR text LIKE ${pattern} ESCAPE '!'
          ORDER BY updated_at DESC
          LIMIT ${maxMatches}
        `.pipe(decodeMatches);
      };

      const decodeDocuments = decodeRows(Document);
      const findDocuments = (id: string) =>
        sql`SELECT id, name, text FROM documents WHERE id = ${id}`.pipe(decodeDocuments);

      const decodeCounts = decodeRows(Schema.Struct({ count: Schema.Number }));
      const countLinks = (documentIds: ReadonlyArray<string>) =>
        sql`
          WITH targets AS (SELECT value AS id FROM json_each(${JSON.stringify(documentIds)}))
          SELECT COUNT(*) AS count
          FROM documents
          WHERE id NOT IN (SELECT id FROM targets) AND EXISTS (
            SELECT 1 FROM targets
            WHERE instr(documents.text, '](' || ${documentUrlPrefix} || targets.id || ')') > 0
          )
        `.pipe(decodeCounts);

      const list = runQuery(findSummaries);

      const get = (id: string) =>
        findDocuments(id).pipe(
          Effect.map(([document]) => document ?? null),
          runQuery,
        );

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          sql.withTransaction,
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      return DocumentStore.of({
        list,
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        get,
        search: (query) => runQuery(findMatches(query)),
        create: ({ id, name, text }) =>
          write(
            Effect.andThen(
              sql`INSERT INTO documents ${sql.insert({ id, name, text, updatedAt: Date.now() })}`,
              searchIndex.index(documentSearchEntry({ id, name, text })),
            ),
          ),
        save: (document) =>
          write(
            Effect.andThen(
              sql`
                UPDATE documents
                SET name = ${document.name}, text = ${document.text}, updated_at = ${Date.now()}
                WHERE id = ${document.id}
              `,
              searchIndex.index(documentSearchEntry(document)),
            ),
          ),
        countLinkingDocuments: (documentIds) =>
          countLinks(documentIds).pipe(
            Effect.map(([{ count }]) => count),
            runQuery,
          ),
        delete: (documentIds) =>
          write(
            Effect.andThen(
              sql`DELETE FROM documents WHERE ${sql.in("id", documentIds)}`,
              searchIndex.remove(documentIds),
            ),
          ).pipe(Effect.andThen(writeAheadLog.truncate)),
        move: (documentIds, folder) =>
          write(sql`UPDATE documents SET folder = ${folder} WHERE ${sql.in("id", documentIds)}`),
      });
    }),
  );
}

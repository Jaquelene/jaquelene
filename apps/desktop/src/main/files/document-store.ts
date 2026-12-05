import { toPlainText } from "@jaquelene/markdown/plain-text";
import { Context, Effect, Layer, Schema, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { Document, DocumentSummary, ListedDocument } from "#bridge/documents.ts";
import { fileLinkPrefix } from "#bridge/files.ts";
import { Files } from "#main/files/files.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { maxMatches, snippetLength, snippetTokens } from "#main/tools/tool-text.ts";

const kind = "document";

export const DocumentMatch = Schema.Struct({
  ...DocumentSummary.fields,
  snippet: Schema.NullOr(Schema.String),
});
export type DocumentMatch = typeof DocumentMatch.Type;

function documentEntry({ id, name, text }: Document) {
  return { id, kind, name, searchText: toPlainText(text) } as const;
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
  }
>()("@jaquelene/desktop/DocumentStore") {
  static readonly layer = Layer.effect(DocumentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const files = yield* Files;
      const searchIndex = yield* SearchIndex;

      const findSummaries = sql`
        SELECT files.id, files.name, folders.name AS folder
        FROM files
        JOIN document_contents ON document_contents.file_id = files.id
        LEFT JOIN folders ON folders.id = files.folder_id
        ORDER BY files.updated_at DESC
      `.pipe(decodeRows(ListedDocument));

      const decodeDocuments = decodeRows(Document);
      const selectDocuments = sql`
        SELECT files.id, files.name, document_contents.text
        FROM files JOIN document_contents ON document_contents.file_id = files.id
      `;
      const findNewest = sql`
        ${selectDocuments} ORDER BY files.updated_at DESC LIMIT ${maxMatches}
      `.pipe(decodeDocuments);
      const findDocuments = (id: string) =>
        sql`${selectDocuments} WHERE files.id = ${id}`.pipe(decodeDocuments);

      const decodeCounts = decodeRows(Schema.Struct({ count: Schema.Number }));
      const countLinks = (documentIds: ReadonlyArray<string>) =>
        sql`
          WITH targets AS (SELECT value AS id FROM json_each(${JSON.stringify(documentIds)}))
          SELECT COUNT(*) AS count
          FROM document_contents
          WHERE file_id NOT IN (SELECT id FROM targets) AND EXISTS (
            SELECT 1 FROM targets
            WHERE instr(document_contents.text, '](' || ${fileLinkPrefix} || targets.id || ')') > 0
          )
        `.pipe(decodeCounts);

      const list = runQuery(findSummaries);

      return DocumentStore.of({
        list,
        changes: files.changes(kind).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        get: (id) =>
          findDocuments(id).pipe(
            Effect.map(([document]) => document ?? null),
            runQuery,
          ),
        search: (query) =>
          query.trim() === ""
            ? findNewest.pipe(
                Effect.map((newest) =>
                  newest.map(({ id, name, text }) => ({
                    id,
                    name,
                    snippet: toPlainText(text).trim().slice(0, snippetLength),
                  })),
                ),
                runQuery,
              )
            : searchIndex
                .search(query, { kinds: [kind], limit: maxMatches, snippetTokens })
                .pipe(
                  Effect.map((results) =>
                    results.map(({ id, title, snippet }) => ({ id, name: title, snippet })),
                  ),
                ),
        create: (document) =>
          files.create(
            documentEntry(document),
            sql`INSERT INTO document_contents ${sql.insert({ fileId: document.id, text: document.text })}`,
          ),
        save: (document) =>
          files.update(
            documentEntry(document),
            sql`UPDATE document_contents SET text = ${document.text} WHERE file_id = ${document.id}`,
          ),
        countLinkingDocuments: (documentIds) =>
          countLinks(documentIds).pipe(
            Effect.map(([{ count }]) => count),
            runQuery,
          ),
      });
    }),
  );
}

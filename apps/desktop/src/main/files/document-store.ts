import { toPlainText } from "@jaquelene/markdown/plain-text";
import { Context, Effect, Layer, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { Document, ListedDocument } from "#bridge/documents.ts";
import { type FilePlacement, Files } from "#main/files/files.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const kind = "document";

function documentEntry({ id, name, text }: Document) {
  return { id, kind, name, searchText: toPlainText(text) } as const;
}

export class DocumentStore extends Context.Service<
  DocumentStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<ListedDocument>>;
    readonly changes: Stream.Stream<ReadonlyArray<ListedDocument>>;
    readonly get: (id: string) => Effect.Effect<Document | null>;
    readonly create: (document: Document, placement: FilePlacement) => Effect.Effect<void>;
    readonly save: (document: Document) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DocumentStore") {
  static readonly layer = Layer.effect(DocumentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const files = yield* Files;

      const findSummaries = sql`
        SELECT files.id, files.name, files.folder_id
        FROM files
        JOIN document_contents ON document_contents.file_id = files.id
        ORDER BY files.updated_at DESC
      `.pipe(decodeRows(ListedDocument));

      const findDocument = (id: string) =>
        sql`
          SELECT files.id, files.name, document_contents.text
          FROM files JOIN document_contents ON document_contents.file_id = files.id
          WHERE files.id = ${id}
        `.pipe(decodeRows(Document));

      const list = runQuery(findSummaries);

      return DocumentStore.of({
        list,
        changes: files.changes(kind).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        get: (id) =>
          findDocument(id).pipe(
            Effect.map(([document]) => document ?? null),
            runQuery,
          ),
        create: (document, placement) =>
          files.create(
            { ...documentEntry(document), ...placement },
            sql`INSERT INTO document_contents ${sql.insert({ fileId: document.id, text: document.text })}`,
          ),
        save: (document) =>
          files.update(
            documentEntry(document),
            sql`UPDATE document_contents SET text = ${document.text} WHERE file_id = ${document.id}`,
          ),
      });
    }),
  );
}

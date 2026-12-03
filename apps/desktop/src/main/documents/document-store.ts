import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import {
  Document,
  documentUrlPrefix,
  DocumentSummary,
  findLinkedDocumentIds,
} from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

export class DocumentStore extends Context.Service<
  DocumentStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<DocumentSummary>>;
    readonly changes: Stream.Stream<ReadonlyArray<DocumentSummary>>;
    readonly get: (id: string) => Effect.Effect<Document | null>;
    readonly followLinks: (
      startIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<Document>>;
    readonly create: (document: Document) => Effect.Effect<void>;
    readonly save: (document: Document) => Effect.Effect<void>;
    readonly countLinkingDocuments: (documentIds: ReadonlyArray<string>) => Effect.Effect<number>;
    readonly delete: (documentIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DocumentStore") {
  static readonly layer = Layer.effect(DocumentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;
      const changeCount = yield* SubscriptionRef.make(0);

      const findSummaries = SqlSchema.findAll({
        Request: Schema.Void,
        Result: DocumentSummary,
        execute: () => sql`SELECT id, name FROM documents ORDER BY updated_at DESC`,
      });

      const findDocuments = SqlSchema.findAll({
        Request: Schema.String,
        Result: Document,
        execute: (id) => sql`SELECT id, name, text FROM documents WHERE id = ${id}`,
      });

      const countLinks = SqlSchema.findAll({
        Request: Schema.fromJsonString(Schema.Array(Schema.String)),
        Result: Schema.Struct({ count: Schema.Number }),
        execute: (documentIds) => sql`
          WITH targets AS (SELECT value AS id FROM json_each(${documentIds}))
          SELECT COUNT(*) AS count
          FROM documents
          WHERE id NOT IN (SELECT id FROM targets) AND EXISTS (
            SELECT 1 FROM targets
            WHERE instr(documents.text, '](' || ${documentUrlPrefix} || targets.id || ')') > 0
          )
        `,
      });

      const list = runQuery(findSummaries(undefined));

      const get = (id: string) =>
        findDocuments(id).pipe(
          Effect.map(([document]) => document ?? null),
          runQuery,
        );

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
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
        followLinks: Effect.fnUntraced(function* (startIds) {
          const ids = new Set(startIds);
          const followed: Document[] = [];
          for (const id of ids) {
            const document = yield* get(id);
            if (!document) continue;
            followed.push(document);
            for (const linkedId of findLinkedDocumentIds(document.text)) ids.add(linkedId);
          }
          return followed;
        }),
        create: ({ id, name, text }) =>
          write(
            sql`INSERT INTO documents ${sql.insert({ id, name, text, updatedAt: Date.now() })}`,
          ),
        save: ({ id, name, text }) =>
          write(sql`
            UPDATE documents SET name = ${name}, text = ${text}, updated_at = ${Date.now()}
            WHERE id = ${id}
          `),
        countLinkingDocuments: (documentIds) =>
          countLinks(documentIds).pipe(
            Effect.map(([{ count }]) => count),
            runQuery,
          ),
        delete: (documentIds) =>
          write(
            sql`DELETE FROM documents WHERE ${sql.in("id", documentIds)}`.pipe(
              Effect.andThen(writeAheadLog.truncate),
            ),
          ),
      });
    }),
  );
}

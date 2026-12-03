import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { CampaignDocumentRole, CampaignDocumentSummary, CampaignSetup } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const CampaignDocument = Schema.Struct({
  ...Document.fields,
  role: CampaignDocumentRole,
});
export type CampaignDocument = typeof CampaignDocument.Type;

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Effect.Effect<ReadonlyArray<CampaignSetup>>;
    readonly documents: (chatId: string) => Effect.Effect<ReadonlyArray<CampaignDocument>>;
    readonly documentChanges: (
      chatId: string,
    ) => Stream.Stream<ReadonlyArray<CampaignDocumentSummary>>;
    readonly getDocument: (chatId: string, id: string) => Effect.Effect<Document | null>;
    readonly saveDocument: (chatId: string, document: Document) => Effect.Effect<void>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      documents: ReadonlyArray<CampaignDocument>,
    ) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const changeCount = yield* SubscriptionRef.make(0);

      const findSetups = SqlSchema.findAll({
        Request: Schema.Void,
        Result: CampaignSetup,
        execute: () => sql`
          SELECT world_id, pc_id, instructions_id, opening_id
          FROM campaign_setups
          ORDER BY id DESC
        `,
      });

      const findDocuments = SqlSchema.findAll({
        Request: Schema.String,
        Result: CampaignDocument,
        execute: (chatId) => sql`
          SELECT document_id AS id, name, text, role
          FROM campaign_documents
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      const findSummaries = SqlSchema.findAll({
        Request: Schema.String,
        Result: CampaignDocumentSummary,
        execute: (chatId) => sql`
          SELECT document_id AS id, name, role
          FROM campaign_documents
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      const documents = (chatId: string) => runQuery(findDocuments(chatId));

      return CampaignStore.of({
        setups: runQuery(findSetups(undefined)),
        documents,
        documentChanges: (chatId) =>
          SubscriptionRef.changes(changeCount).pipe(
            Stream.mapEffect(() => runQuery(findSummaries(chatId))),
            Stream.changes,
          ),
        getDocument: (chatId, id) =>
          Effect.map(documents(chatId), (list) => {
            const document = list.find((candidate) => candidate.id === id);
            return document ? { id, name: document.name, text: document.text } : null;
          }),
        saveDocument: (chatId, { id, name, text }) =>
          sql`
            UPDATE campaign_documents SET name = ${name}, text = ${text}
            WHERE chat_id = ${chatId} AND document_id = ${id}
          `.pipe(
            Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
            runQuery,
          ),
        create: (chatId, setup, documents) =>
          Effect.gen(function* () {
            yield* Effect.forEach(
              documents,
              ({ id, ...document }, position) =>
                sql`INSERT INTO campaign_documents ${sql.insert({ ...document, chatId, documentId: id, position })}`,
              { discard: true },
            );
            yield* sql`INSERT INTO campaign_setups ${sql.insert(setup)}`;
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}

import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import {
  CampaignCovers,
  CampaignDocumentRole,
  CampaignDocumentSummary,
  CampaignSetup,
} from "#bridge/campaigns.ts";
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
    readonly documentSummaries: (
      chatId: string,
    ) => Effect.Effect<ReadonlyArray<CampaignDocumentSummary>>;
    readonly getDocument: (chatId: string, id: string) => Effect.Effect<Document | null>;
    readonly addDocuments: (
      chatId: string,
      documents: ReadonlyArray<CampaignDocument>,
    ) => Effect.Effect<void>;
    readonly saveDocument: (chatId: string, document: Document) => Effect.Effect<void>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      documents: ReadonlyArray<CampaignDocument>,
    ) => Effect.Effect<void>;
    readonly narrator: (chatId: string) => Effect.Effect<Document | null>;
    readonly narratorChanges: (chatId: string) => Stream.Stream<string | null>;
    readonly setNarrator: (chatId: string, narratorId: string | null) => Effect.Effect<void>;
    readonly titlesNarratedBy: (
      documentIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>>;
    readonly covers: Stream.Stream<CampaignCovers>;
    readonly setCover: (chatId: string, assetId: string | null) => Effect.Effect<void>;
    readonly removeCovers: (assetIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const documentCount = yield* SubscriptionRef.make(0);
      const coverCount = yield* SubscriptionRef.make(0);
      const narratorCount = yield* SubscriptionRef.make(0);

      const findCovers = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Schema.Struct({ chatId: Schema.String, assetId: Schema.String }),
        execute: () => sql`SELECT chat_id, asset_id FROM campaign_covers`,
      });

      const findSetups = SqlSchema.findAll({
        Request: Schema.Void,
        Result: CampaignSetup,
        execute: () => sql`
          SELECT world_id, pc_id, narrator_id, opening_id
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

      const findDocument = SqlSchema.findAll({
        Request: Schema.Struct({ chatId: Schema.String, id: Schema.String }),
        Result: Document,
        execute: ({ chatId, id }) => sql`
          SELECT document_id AS id, name, text
          FROM campaign_documents
          WHERE chat_id = ${chatId} AND document_id = ${id}
        `,
      });

      const findNarrator = SqlSchema.findAll({
        Request: Schema.String,
        Result: Document,
        execute: (chatId) => sql`
          SELECT documents.id, documents.name, documents.text
          FROM campaign_narrators JOIN documents ON documents.id = campaign_narrators.narrator_id
          WHERE campaign_narrators.chat_id = ${chatId}
        `,
      });

      const findNarratorId = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ narratorId: Schema.String }),
        execute: (chatId) =>
          sql`SELECT narrator_id FROM campaign_narrators WHERE chat_id = ${chatId}`,
      });

      const findNarratedTitles = SqlSchema.findAll({
        Request: Schema.fromJsonString(Schema.Array(Schema.String)),
        Result: Schema.Struct({ title: Schema.String }),
        execute: (documentIds) => sql`
          SELECT chats.title
          FROM campaign_narrators JOIN chats ON chats.id = campaign_narrators.chat_id
          WHERE campaign_narrators.narrator_id IN (SELECT value FROM json_each(${documentIds}))
          ORDER BY chats.updated_at DESC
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

      const announce = (counter: SubscriptionRef.SubscriptionRef<number>) =>
        SubscriptionRef.update(counter, (count) => count + 1);
      const documentSummaries = (chatId: string) => runQuery(findSummaries(chatId));

      const writeNarrator = (chatId: string, narratorId: string | null) =>
        narratorId === null
          ? sql`DELETE FROM campaign_narrators WHERE chat_id = ${chatId}`
          : sql`
              INSERT INTO campaign_narrators ${sql.insert({ chatId, narratorId })}
              ON CONFLICT (chat_id) DO UPDATE SET narrator_id = excluded.narrator_id
            `;

      const appendDocuments = (chatId: string, documents: ReadonlyArray<CampaignDocument>) =>
        Effect.forEach(
          documents,
          ({ id, name, text, role }) => sql`
            INSERT INTO campaign_documents (chat_id, document_id, position, role, name, text)
            SELECT ${chatId}, ${id}, COALESCE(MAX(position) + 1, 0), ${role}, ${name}, ${text}
            FROM campaign_documents
            WHERE chat_id = ${chatId}
            ON CONFLICT DO NOTHING
          `,
          { discard: true },
        );

      return CampaignStore.of({
        narrator: (chatId) =>
          findNarrator(chatId).pipe(
            Effect.map(([narrator]) => narrator ?? null),
            runQuery,
          ),
        narratorChanges: (chatId) =>
          SubscriptionRef.changes(narratorCount).pipe(
            Stream.mapEffect(() => runQuery(findNarratorId(chatId))),
            Stream.map(([row]) => row?.narratorId ?? null),
            Stream.changes,
          ),
        setNarrator: (chatId, narratorId) =>
          writeNarrator(chatId, narratorId).pipe(Effect.andThen(announce(narratorCount)), runQuery),
        titlesNarratedBy: (documentIds) =>
          findNarratedTitles(documentIds).pipe(
            Effect.map((rows) => rows.map(({ title }) => title)),
            runQuery,
          ),
        covers: SubscriptionRef.changes(coverCount).pipe(
          Stream.mapEffect(() => runQuery(findCovers(undefined))),
          Stream.map((rows) => Object.fromEntries(rows.map((row) => [row.chatId, row.assetId]))),
        ),
        setCover: (chatId, assetId) =>
          (assetId === null
            ? sql`DELETE FROM campaign_covers WHERE chat_id = ${chatId}`
            : sql`
                INSERT INTO campaign_covers ${sql.insert({ chatId, assetId })}
                ON CONFLICT (chat_id) DO UPDATE SET asset_id = excluded.asset_id
              `
          ).pipe(Effect.andThen(announce(coverCount)), runQuery),
        removeCovers: (assetIds) =>
          sql`DELETE FROM campaign_covers WHERE ${sql.in("asset_id", assetIds)}`.pipe(
            Effect.andThen(announce(coverCount)),
            runQuery,
          ),
        setups: runQuery(findSetups(undefined)),
        documents: (chatId) => runQuery(findDocuments(chatId)),
        documentSummaries,
        documentChanges: (chatId) =>
          SubscriptionRef.changes(documentCount).pipe(
            Stream.mapEffect(() => documentSummaries(chatId)),
            Stream.changes,
          ),
        getDocument: (chatId, id) =>
          findDocument({ chatId, id }).pipe(
            Effect.map(([document]) => document ?? null),
            runQuery,
          ),
        saveDocument: (chatId, { id, name, text }) =>
          sql`
            UPDATE campaign_documents SET name = ${name}, text = ${text}
            WHERE chat_id = ${chatId} AND document_id = ${id}
          `.pipe(Effect.andThen(announce(documentCount)), runQuery),
        addDocuments: (chatId, documents) =>
          appendDocuments(chatId, documents).pipe(
            Effect.andThen(announce(documentCount)),
            sql.withTransaction,
            runQuery,
          ),
        create: (chatId, setup, documents) =>
          appendDocuments(chatId, documents).pipe(
            Effect.andThen(sql`INSERT INTO campaign_setups ${sql.insert(setup)}`),
            Effect.andThen(writeNarrator(chatId, setup.narratorId)),
            sql.withTransaction,
            runQuery,
          ),
      });
    }),
  );
}

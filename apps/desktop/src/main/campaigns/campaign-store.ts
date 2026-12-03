import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import {
  CampaignCovers,
  CampaignSetup,
  KnowledgeDocumentSummary,
  KnowledgeRole,
} from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const KnowledgeDocument = Schema.Struct({
  ...Document.fields,
  role: KnowledgeRole,
});
export type KnowledgeDocument = typeof KnowledgeDocument.Type;

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Effect.Effect<ReadonlyArray<CampaignSetup>>;
    readonly knowledge: (chatId: string) => Effect.Effect<ReadonlyArray<KnowledgeDocument>>;
    readonly knowledgeChanges: (
      chatId: string,
    ) => Stream.Stream<ReadonlyArray<KnowledgeDocumentSummary>>;
    readonly knowledgeSummaries: (
      chatId: string,
    ) => Effect.Effect<ReadonlyArray<KnowledgeDocumentSummary>>;
    readonly getKnowledgeDocument: (chatId: string, id: string) => Effect.Effect<Document | null>;
    readonly addKnowledge: (
      chatId: string,
      documents: ReadonlyArray<KnowledgeDocument>,
    ) => Effect.Effect<void>;
    readonly saveKnowledgeDocument: (chatId: string, document: Document) => Effect.Effect<void>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      documents: ReadonlyArray<KnowledgeDocument>,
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
      const knowledgeCount = yield* SubscriptionRef.make(0);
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

      const findKnowledge = SqlSchema.findAll({
        Request: Schema.String,
        Result: KnowledgeDocument,
        execute: (chatId) => sql`
          SELECT document_id AS id, name, text, role
          FROM campaign_knowledge
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      const findKnowledgeDocument = SqlSchema.findAll({
        Request: Schema.Struct({ chatId: Schema.String, id: Schema.String }),
        Result: Document,
        execute: ({ chatId, id }) => sql`
          SELECT document_id AS id, name, text
          FROM campaign_knowledge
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

      const findKnowledgeSummaries = SqlSchema.findAll({
        Request: Schema.String,
        Result: KnowledgeDocumentSummary,
        execute: (chatId) => sql`
          SELECT document_id AS id, name, role
          FROM campaign_knowledge
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      const announce = (counter: SubscriptionRef.SubscriptionRef<number>) =>
        SubscriptionRef.update(counter, (count) => count + 1);
      const knowledgeSummaries = (chatId: string) => runQuery(findKnowledgeSummaries(chatId));

      const writeNarrator = (chatId: string, narratorId: string | null) =>
        narratorId === null
          ? sql`DELETE FROM campaign_narrators WHERE chat_id = ${chatId}`
          : sql`
              INSERT INTO campaign_narrators ${sql.insert({ chatId, narratorId })}
              ON CONFLICT (chat_id) DO UPDATE SET narrator_id = excluded.narrator_id
            `;

      const appendKnowledge = (chatId: string, documents: ReadonlyArray<KnowledgeDocument>) =>
        Effect.forEach(
          documents,
          ({ id, name, text, role }) => sql`
            INSERT INTO campaign_knowledge (chat_id, document_id, position, role, name, text)
            SELECT ${chatId}, ${id}, COALESCE(MAX(position) + 1, 0), ${role}, ${name}, ${text}
            FROM campaign_knowledge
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
        knowledge: (chatId) => runQuery(findKnowledge(chatId)),
        knowledgeSummaries,
        knowledgeChanges: (chatId) =>
          SubscriptionRef.changes(knowledgeCount).pipe(
            Stream.mapEffect(() => knowledgeSummaries(chatId)),
            Stream.changes,
          ),
        getKnowledgeDocument: (chatId, id) =>
          findKnowledgeDocument({ chatId, id }).pipe(
            Effect.map(([document]) => document ?? null),
            runQuery,
          ),
        saveKnowledgeDocument: (chatId, { id, name, text }) =>
          sql`
            UPDATE campaign_knowledge SET name = ${name}, text = ${text}
            WHERE chat_id = ${chatId} AND document_id = ${id}
          `.pipe(Effect.andThen(announce(knowledgeCount)), runQuery),
        addKnowledge: (chatId, documents) =>
          appendKnowledge(chatId, documents).pipe(
            Effect.andThen(announce(knowledgeCount)),
            sql.withTransaction,
            runQuery,
          ),
        create: (chatId, setup, documents) =>
          appendKnowledge(chatId, documents).pipe(
            Effect.andThen(sql`INSERT INTO campaign_setups ${sql.insert(setup)}`),
            Effect.andThen(writeNarrator(chatId, setup.narratorId)),
            sql.withTransaction,
            runQuery,
          ),
      });
    }),
  );
}

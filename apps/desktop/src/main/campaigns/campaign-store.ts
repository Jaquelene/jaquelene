import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { CampaignCovers } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly create: (
      chatId: string,
      scenarioId: string,
      narratorId: string | null,
    ) => Effect.Effect<void, SqlError.SqlError>;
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
      const coverCount = yield* SubscriptionRef.make(0);
      const narratorCount = yield* SubscriptionRef.make(0);

      const decodeCovers = decodeRows(
        Schema.Struct({ chatId: Schema.String, assetId: Schema.String }),
      );
      const findCovers = sql`SELECT chat_id, asset_id FROM campaign_covers`.pipe(decodeCovers);

      const decodeNarrators = decodeRows(Document);
      const findNarrator = (chatId: string) =>
        sql`
          SELECT documents.id, documents.name, documents.text
          FROM campaigns JOIN documents ON documents.id = campaigns.narrator_id
          WHERE campaigns.chat_id = ${chatId}
        `.pipe(decodeNarrators);

      const decodeNarratorIds = decodeRows(
        Schema.Struct({ narratorId: Schema.NullOr(Schema.String) }),
      );
      const findNarratorId = (chatId: string) =>
        sql`SELECT narrator_id FROM campaigns WHERE chat_id = ${chatId}`.pipe(decodeNarratorIds);

      const decodeTitles = decodeRows(Schema.Struct({ title: Schema.String }));
      const findNarratedTitles = (documentIds: ReadonlyArray<string>) =>
        sql`
          SELECT chats.title
          FROM campaigns JOIN chats ON chats.id = campaigns.chat_id
          WHERE campaigns.narrator_id IN (SELECT value FROM json_each(${JSON.stringify(documentIds)}))
          ORDER BY chats.updated_at DESC
        `.pipe(decodeTitles);

      const announce = (counter: SubscriptionRef.SubscriptionRef<number>) =>
        SubscriptionRef.update(counter, (count) => count + 1);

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
          sql`UPDATE campaigns SET narrator_id = ${narratorId} WHERE chat_id = ${chatId}`.pipe(
            Effect.andThen(announce(narratorCount)),
            runQuery,
          ),
        titlesNarratedBy: (documentIds) =>
          findNarratedTitles(documentIds).pipe(
            Effect.map((rows) => rows.map(({ title }) => title)),
            runQuery,
          ),
        covers: SubscriptionRef.changes(coverCount).pipe(
          Stream.mapEffect(() => runQuery(findCovers)),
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
        create: (chatId, scenarioId, narratorId) =>
          sql`INSERT INTO campaigns ${sql.insert({ chatId, scenarioId, narratorId })}`,
      });
    }),
  );
}

import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient } from "effect/sql";
import { CampaignCovers, CampaignSetup } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Stream.Stream<ReadonlyArray<CampaignSetup>>;
    readonly create: (chatId: string, setup: CampaignSetup) => Effect.Effect<void>;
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
      const setupCount = yield* SubscriptionRef.make(0);

      const decodeCovers = decodeRows(
        Schema.Struct({ chatId: Schema.String, assetId: Schema.String }),
      );
      const findCovers = sql`SELECT chat_id, asset_id FROM campaign_covers`.pipe(decodeCovers);

      const decodeSetups = decodeRows(CampaignSetup);
      const findSetups = sql`
        SELECT world_id, pc_id, narrator_id, opening_id
        FROM campaign_setups
        ORDER BY id DESC
      `.pipe(decodeSetups);

      const decodeNarrators = decodeRows(Document);
      const findNarrator = (chatId: string) =>
        sql`
          SELECT documents.id, documents.name, documents.text
          FROM campaign_narrators JOIN documents ON documents.id = campaign_narrators.narrator_id
          WHERE campaign_narrators.chat_id = ${chatId}
        `.pipe(decodeNarrators);

      const decodeNarratorIds = decodeRows(Schema.Struct({ narratorId: Schema.String }));
      const findNarratorId = (chatId: string) =>
        sql`SELECT narrator_id FROM campaign_narrators WHERE chat_id = ${chatId}`.pipe(
          decodeNarratorIds,
        );

      const decodeTitles = decodeRows(Schema.Struct({ title: Schema.String }));
      const findNarratedTitles = (documentIds: ReadonlyArray<string>) =>
        sql`
          SELECT chats.title
          FROM campaign_narrators JOIN chats ON chats.id = campaign_narrators.chat_id
          WHERE campaign_narrators.narrator_id IN (SELECT value FROM json_each(${JSON.stringify(documentIds)}))
          ORDER BY chats.updated_at DESC
        `.pipe(decodeTitles);

      const announce = (counter: SubscriptionRef.SubscriptionRef<number>) =>
        SubscriptionRef.update(counter, (count) => count + 1);

      const writeNarrator = (chatId: string, narratorId: string | null) =>
        narratorId === null
          ? sql`DELETE FROM campaign_narrators WHERE chat_id = ${chatId}`
          : sql`
              INSERT INTO campaign_narrators ${sql.insert({ chatId, narratorId })}
              ON CONFLICT (chat_id) DO UPDATE SET narrator_id = excluded.narrator_id
            `;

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
        setups: SubscriptionRef.changes(setupCount).pipe(
          Stream.mapEffect(() => runQuery(findSetups)),
        ),
        create: (chatId, setup) =>
          sql`INSERT INTO campaign_setups ${sql.insert(setup)}`.pipe(
            Effect.andThen(writeNarrator(chatId, setup.narratorId)),
            Effect.andThen(announce(setupCount)),
            sql.withTransaction,
            runQuery,
          ),
      });
    }),
  );
}

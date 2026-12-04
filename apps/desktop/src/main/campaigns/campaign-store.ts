import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { CampaignCovers } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const TitledItem = Schema.Struct({ id: Schema.String, title: Schema.String });
type TitledItem = typeof TitledItem.Type;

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
    readonly covers: Effect.Effect<CampaignCovers>;
    readonly scenarioOf: (chatId: string) => Effect.Effect<TitledItem | null>;
    readonly playedFrom: (scenarioId: string) => Effect.Effect<ReadonlyArray<TitledItem>>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const narratorCount = yield* SubscriptionRef.make(0);

      const decodeCovers = decodeRows(
        Schema.Struct({ chatId: Schema.String, assetId: Schema.String }),
      );
      const findCovers = sql`
        SELECT campaigns.chat_id, scenarios.cover_id AS asset_id
        FROM campaigns JOIN scenarios ON scenarios.id = campaigns.scenario_id
        WHERE scenarios.cover_id IS NOT NULL
      `.pipe(decodeCovers);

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

      const decodeTitledItems = decodeRows(TitledItem);
      const findScenarioOf = (chatId: string) =>
        sql`
          SELECT scenarios.id, scenarios.title
          FROM campaigns JOIN scenarios ON scenarios.id = campaigns.scenario_id
          WHERE campaigns.chat_id = ${chatId}
        `.pipe(decodeTitledItems);
      const findPlayedFrom = (scenarioId: string) =>
        sql`
          SELECT chats.id, chats.title
          FROM campaigns JOIN chats ON chats.id = campaigns.chat_id
          WHERE campaigns.scenario_id = ${scenarioId}
          ORDER BY chats.updated_at DESC
        `.pipe(decodeTitledItems);

      return CampaignStore.of({
        scenarioOf: (chatId) =>
          findScenarioOf(chatId).pipe(
            Effect.map(([scenario]) =>
              scenario ? { ...scenario, title: getScenarioTitle(scenario) } : null,
            ),
            runQuery,
          ),
        playedFrom: (scenarioId) => runQuery(findPlayedFrom(scenarioId)),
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
            Effect.andThen(SubscriptionRef.update(narratorCount, (count) => count + 1)),
            runQuery,
          ),
        titlesNarratedBy: (documentIds) =>
          findNarratedTitles(documentIds).pipe(
            Effect.map((rows) => rows.map(({ title }) => title)),
            runQuery,
          ),
        covers: findCovers.pipe(
          Effect.map((rows) => Object.fromEntries(rows.map((row) => [row.chatId, row.assetId]))),
          runQuery,
        ),
        create: (chatId, scenarioId, narratorId) =>
          sql`INSERT INTO campaigns ${sql.insert({ chatId, scenarioId, narratorId })}`,
      });
    }),
  );
}

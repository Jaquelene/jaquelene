import { Context, Effect, Layer, Schema, Stream } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import type { CampaignScenarios } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { makeChangeSignals } from "#main/storage/change-signals.ts";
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
    readonly narrating: (
      documentIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>>;
    readonly scenarioIds: Effect.Effect<CampaignScenarios>;
    readonly scenarioOf: (chatId: string) => Effect.Effect<TitledItem | null>;
    readonly playedFrom: (scenarioId: string) => Effect.Effect<ReadonlyArray<TitledItem>>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const narrators = yield* makeChangeSignals;

      const decodeScenarioIds = decodeRows(
        Schema.Struct({ chatId: Schema.String, scenarioId: Schema.String }),
      );
      const findScenarioIds = sql`
        SELECT chat_id, scenario_id FROM campaigns WHERE scenario_id IS NOT NULL
      `.pipe(decodeScenarioIds);

      const decodeNarrators = decodeRows(Document);
      const findNarrator = (chatId: string) =>
        sql`
          SELECT files.id, files.name, document_contents.text
          FROM campaigns
          JOIN files ON files.id = campaigns.narrator_id
          JOIN document_contents ON document_contents.file_id = files.id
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

      const findNarrating = (documentIds: ReadonlyArray<string>) =>
        sql`
          SELECT DISTINCT narrator_id FROM campaigns
          WHERE narrator_id IN (SELECT value FROM json_each(${JSON.stringify(documentIds)}))
        `.pipe(decodeNarratorIds);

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
          narrators.changes(chatId).pipe(
            Stream.mapEffect(() => runQuery(findNarratorId(chatId))),
            Stream.map(([row]) => row?.narratorId ?? null),
            Stream.changes,
          ),
        setNarrator: (chatId, narratorId) =>
          sql`UPDATE campaigns SET narrator_id = ${narratorId} WHERE chat_id = ${chatId}`.pipe(
            Effect.andThen(narrators.announce(chatId)),
            runQuery,
          ),
        titlesNarratedBy: (documentIds) =>
          findNarratedTitles(documentIds).pipe(
            Effect.map((rows) => rows.map(({ title }) => title)),
            runQuery,
          ),
        narrating: (documentIds) =>
          findNarrating(documentIds).pipe(
            Effect.map((rows) => rows.flatMap(({ narratorId }) => narratorId ?? [])),
            runQuery,
          ),
        scenarioIds: findScenarioIds.pipe(
          Effect.map((rows) => Object.fromEntries(rows.map((row) => [row.chatId, row.scenarioId]))),
          runQuery,
        ),
        create: (chatId, scenarioId, narratorId) =>
          sql`INSERT INTO campaigns ${sql.insert({ chatId, scenarioId, narratorId })}`,
      });
    }),
  );
}

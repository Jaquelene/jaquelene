import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { getScenarioTitle, Scenario, scenarioPieceKeys } from "#bridge/scenarios.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { Files } from "#main/files/files.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { idSetChanges } from "#main/id-set-changes.ts";
import { type SearchEntry, SearchIndex } from "#main/search/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

function scenarioSearchEntry({
  id,
  title,
  description,
}: Pick<Scenario, "id" | "title" | "description">): SearchEntry {
  return { kind: "scenario", id, title, body: description };
}

export class ScenarioStore extends Context.Service<
  ScenarioStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<Scenario>>;
    readonly changes: Stream.Stream<ReadonlyArray<Scenario>>;
    readonly get: (id: string) => Effect.Effect<Scenario | null>;
    readonly save: (scenario: Scenario) => Effect.Effect<void>;
    readonly rename: (id: string, title: string) => Effect.Effect<void>;
    readonly delete: (scenarioIds: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly titlesUsing: (
      documentIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>>;
  }
>()("@jaquelene/desktop/ScenarioStore") {
  static readonly layer = Layer.effect(ScenarioStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const documentStore = yield* DocumentStore;
      const imageStore = yield* ImageStore;
      const files = yield* Files;
      const searchIndex = yield* SearchIndex;
      const changeCount = yield* SubscriptionRef.make(0);

      const decodeScenarios = decodeRows(Scenario);
      const columns = sql`
        id, title, description, cover_id, banner_id, icon_id, world_id, protagonist_id, narrator_id, opening_id
      `;
      const findScenarios = sql`
        SELECT ${columns} FROM scenarios ORDER BY updated_at DESC
      `.pipe(decodeScenarios);
      const findScenario = (id: string) =>
        sql`SELECT ${columns} FROM scenarios WHERE id = ${id}`.pipe(decodeScenarios);

      const decodeTitles = decodeRows(Schema.Struct({ title: Schema.String }));
      const findTitlesUsing = (documentIds: ReadonlyArray<string>) =>
        sql`
          WITH targets AS (SELECT value AS id FROM json_each(${JSON.stringify(documentIds)}))
          SELECT title FROM scenarios
          WHERE world_id IN targets OR protagonist_id IN targets
            OR narrator_id IN targets OR opening_id IN targets
          ORDER BY updated_at DESC
        `.pipe(decodeTitles);

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          sql.withTransaction,
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      const triggers: ReadonlyArray<Stream.Stream<unknown>> = [
        SubscriptionRef.changes(changeCount),
        idSetChanges(documentStore.changes),
        idSetChanges(imageStore.changes),
      ];

      const list = runQuery(findScenarios);

      const refilePieces = Effect.fnUntraced(function* (id: string, title: string) {
        const [previous] = yield* runQuery(findScenario(id));
        if (!previous) return;
        const from = getScenarioTitle(previous);
        const to = getScenarioTitle({ title });
        if (from === to) return;
        const pieceIds = new Set(scenarioPieceKeys.map((key) => previous[key]));
        const moved = (yield* documentStore.list)
          .filter((document) => document.folder === from && pieceIds.has(document.id))
          .map((document) => document.id);
        if (moved.length > 0) yield* files.move(moved, to);
      });

      return ScenarioStore.of({
        list,
        changes: Stream.mergeAll(triggers, { concurrency: "unbounded" }).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        get: (id) =>
          findScenario(id).pipe(
            Effect.map(([scenario]) => scenario ?? null),
            runQuery,
          ),
        save: (scenario) => {
          const row = { ...scenario, updatedAt: Date.now() };
          const upsert = sql`
            INSERT INTO scenarios ${sql.insert(row)}
            ON CONFLICT (id) DO UPDATE SET
              title = excluded.title,
              description = excluded.description,
              cover_id = excluded.cover_id,
              banner_id = excluded.banner_id,
              icon_id = excluded.icon_id,
              world_id = excluded.world_id,
              protagonist_id = excluded.protagonist_id,
              narrator_id = excluded.narrator_id,
              opening_id = excluded.opening_id,
              updated_at = excluded.updated_at
          `;
          return refilePieces(scenario.id, scenario.title).pipe(
            Effect.andThen(
              write(Effect.andThen(upsert, searchIndex.index(scenarioSearchEntry(scenario)))),
            ),
          );
        },
        rename: (id, title) =>
          Effect.andThen(
            refilePieces(id, title),
            write(
              Effect.andThen(
                sql`UPDATE scenarios SET title = ${title} WHERE id = ${id}`,
                searchIndex.retitle(id, title),
              ),
            ),
          ),
        delete: (scenarioIds) =>
          write(
            Effect.andThen(
              sql`DELETE FROM scenarios WHERE ${sql.in("id", scenarioIds)}`,
              searchIndex.remove(scenarioIds),
            ),
          ),
        titlesUsing: (documentIds) =>
          findTitlesUsing(documentIds).pipe(
            Effect.map((rows) => rows.map(getScenarioTitle)),
            runQuery,
          ),
      });
    }),
  );
}

import { Context, Effect, Layer } from "effect";
import { getDocumentName } from "#bridge/documents.ts";
import { type Scenario, scenarioPieceKeys } from "#bridge/scenarios.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";

function piecesOf(scenario: Scenario) {
  return scenarioPieceKeys.flatMap((key) => scenario[key] ?? []);
}

export class Scenarios extends Context.Service<
  Scenarios,
  {
    readonly keptPieceNames: (
      scenarioIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>>;
    readonly delete: (scenarioIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Scenarios") {
  static readonly layer = Layer.effect(Scenarios)(
    Effect.gen(function* () {
      const scenarioStore = yield* ScenarioStore;
      const campaignStore = yield* CampaignStore;
      const documentStore = yield* DocumentStore;

      const sortPieces = Effect.fnUntraced(function* (scenarioIds: ReadonlyArray<string>) {
        const deleting = new Set(scenarioIds);
        const all = yield* scenarioStore.list;
        const pieceIds = new Set(all.filter(({ id }) => deleting.has(id)).flatMap(piecesOf));
        const inUse = new Set([
          ...all.filter(({ id }) => !deleting.has(id)).flatMap(piecesOf),
          ...(yield* campaignStore.narrating([...pieceIds])),
        ]);
        return {
          orphaned: [...pieceIds].filter((id) => !inUse.has(id)),
          kept: [...pieceIds].filter((id) => inUse.has(id)),
        };
      });

      return Scenarios.of({
        keptPieceNames: Effect.fnUntraced(function* (scenarioIds) {
          const { kept } = yield* sortPieces(scenarioIds);
          const documents = yield* documentStore.list;
          return documents.filter(({ id }) => kept.includes(id)).map(getDocumentName);
        }),
        delete: Effect.fnUntraced(function* (scenarioIds) {
          const { orphaned } = yield* sortPieces(scenarioIds);
          yield* scenarioStore.delete(scenarioIds);
          if (orphaned.length > 0) yield* documentStore.delete(orphaned);
        }),
      });
    }),
  );
}

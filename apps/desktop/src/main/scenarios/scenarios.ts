import { randomUUID } from "node:crypto";
import { Context, Effect, Layer } from "effect";
import { getDocumentName } from "#bridge/documents.ts";
import { scenarioTitleMaxLength } from "#bridge/scenario-fields.ts";
import {
  getScenarioTitle,
  type Scenario,
  type ScenarioPieceKey,
  scenarioPieceKeys,
} from "#bridge/scenarios.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { Files } from "#main/files/files.ts";
import { Folders } from "#main/files/folders.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";

const copySuffix = " copy";

function piecesOf(scenario: Scenario) {
  return scenarioPieceKeys.flatMap((key) => scenario[key] ?? []);
}

function copyTitle(scenario: Scenario) {
  return (
    getScenarioTitle(scenario).slice(0, scenarioTitleMaxLength - copySuffix.length) + copySuffix
  );
}

export class Scenarios extends Context.Service<
  Scenarios,
  {
    readonly keptPieceNames: (
      scenarioIds: ReadonlyArray<string>,
    ) => Effect.Effect<ReadonlyArray<string>>;
    readonly delete: (scenarioIds: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly duplicate: (scenarioId: string) => Effect.Effect<string>;
  }
>()("@jaquelene/desktop/Scenarios") {
  static readonly layer = Layer.effect(Scenarios)(
    Effect.gen(function* () {
      const scenarioStore = yield* ScenarioStore;
      const campaignStore = yield* CampaignStore;
      const documentStore = yield* DocumentStore;
      const files = yield* Files;
      const folders = yield* Folders;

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
          if (orphaned.length > 0) yield* files.delete(orphaned);
        }),
        duplicate: Effect.fnUntraced(function* (scenarioId) {
          const all = yield* scenarioStore.list;
          const source = all.find(({ id }) => id === scenarioId);
          if (!source) return yield* Effect.die(new Error(`Scenario ${scenarioId} does not exist`));
          const shared = new Set(all.filter(({ id }) => id !== scenarioId).flatMap(piecesOf));
          const title = copyTitle(source);
          const copies: { [Key in ScenarioPieceKey]?: string } = {};
          let folderId: string | undefined;
          for (const key of scenarioPieceKeys) {
            const pieceId = source[key];
            const document =
              pieceId && !shared.has(pieceId) ? yield* documentStore.get(pieceId) : null;
            if (document) {
              const id = randomUUID();
              copies[key] = id;
              folderId ??= yield* folders.ensure(getScenarioTitle({ title }), null);
              yield* documentStore.create({ ...document, id }, { folderId, provenance: null });
            }
          }
          const copy: Scenario = { ...source, ...copies, id: randomUUID(), title };
          yield* scenarioStore.save(copy);
          return copy.id;
        }),
      });
    }),
  );
}

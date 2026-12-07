import { randomUUID } from "node:crypto";
import { Effect, Schema, Struct } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { getDocumentName } from "#bridge/documents.ts";
import { getEntryName } from "#bridge/entries.ts";
import {
  artworkSlots,
  artworkSpecs,
  getScenarioTitle,
  type Scenario,
  type ScenarioPieceKey,
} from "#bridge/scenarios.ts";
import { toolInputs } from "#bridge/steps.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { Files } from "#main/files/files.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import {
  Approvals,
  ChangeOutcome,
  changeOutcomeHelp,
  settleOutcome,
} from "#main/tools/approvals.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const notFound = "No scenario has this id.";

const pieceLabels = {
  worldId: "World",
  protagonistId: "Protagonist",
  narratorId: "Narrator",
  openingId: "Opening",
} satisfies Record<ScenarioPieceKey, string>;
const pieces = Struct.keys(pieceLabels);

const PieceDocument = Schema.NullOr(Schema.Struct({ id: Schema.String, name: Schema.String }));
type PieceDocument = typeof PieceDocument.Type;

const ListScenarios = Tool.make("ListScenarios", {
  description:
    "List the user's scenarios with their ids, titles and descriptions, most recently edited first.",
  parameters: Tool.EmptyParams,
  success: Schema.Array(
    Schema.Struct({ id: Schema.String, title: Schema.String, description: Schema.String }),
  ),
}).annotate(Tool.Readonly, true);

const ReadScenario = Tool.make("ReadScenario", {
  description:
    "Read a scenario: its title, description, the documents every campaign played from it starts with (world, the protagonist the user plays, narrator and opening, each null when unset) and the campaigns played from it. ReadFile reads a piece's text.",
  parameters: Schema.Struct(toolInputs.ReadScenario),
  success: Schema.Struct({
    id: Schema.String,
    title: Schema.String,
    description: Schema.String,
    world: PieceDocument,
    protagonist: PieceDocument,
    narrator: PieceDocument,
    opening: PieceDocument,
    campaigns: Schema.Array(Schema.Struct({ id: Schema.String, title: Schema.String })),
  }),
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

const CreateScenario = Tool.make("CreateScenario", {
  description: `Propose a new scenario: a reusable setup the user plays as campaigns. Its pieces are document ids: worldId, protagonistId for the protagonist the user plays, narratorId for how the story is told and openingId for the first message; leave one out for none. ${changeOutcomeHelp} id is the new scenario's id when it was applied.`,
  parameters: Schema.Struct(toolInputs.CreateScenario),
  success: Schema.Struct({ outcome: ChangeOutcome, id: Schema.NullOr(Schema.String) }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

const EditScenario = Tool.make("EditScenario", {
  description: `Propose changes to a scenario. Pass only the fields to change; null clears a piece or artwork. coverId, bannerId and iconId take image ids. Changes reach campaigns started afterwards, not ones already played. ${changeOutcomeHelp}`,
  parameters: Schema.Struct(toolInputs.EditScenario),
  success: Schema.Struct({ outcome: ChangeOutcome }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

export const ScenarioToolkit = Toolkit.make(
  ListScenarios,
  ReadScenario,
  CreateScenario,
  EditScenario,
);

export const makeScenarioToolHandlers = Effect.gen(function* () {
  const scenarioStore = yield* ScenarioStore;
  const documentStore = yield* DocumentStore;
  const campaignStore = yield* CampaignStore;
  const files = yield* Files;
  const approvals = yield* Approvals;

  const findPiece = (id: string | null): Effect.Effect<PieceDocument, string> =>
    id === null
      ? Effect.succeed(null)
      : Effect.flatMap(documentStore.get(id), (document) =>
          document
            ? Effect.succeed({ id, name: getDocumentName(document) })
            : Effect.fail(`No document has the id ${id}.`),
        );

  const findPieces = (scenario: Scenario) =>
    Effect.all({
      worldId: findPiece(scenario.worldId),
      protagonistId: findPiece(scenario.protagonistId),
      narratorId: findPiece(scenario.narratorId),
      openingId: findPiece(scenario.openingId),
    });

  const findArtwork = (id: string | null): Effect.Effect<string | null, string> =>
    id === null
      ? Effect.succeed(null)
      : Effect.flatMap(files.find(id), (file) =>
          file?.kind === "image"
            ? Effect.succeed(getEntryName(file))
            : Effect.fail(`No image has the id ${id}.`),
        );

  const findArtworks = (scenario: Scenario) =>
    Effect.all({
      coverId: findArtwork(scenario.coverId),
      bannerId: findArtwork(scenario.bannerId),
      iconId: findArtwork(scenario.iconId),
    });

  const describe = (scenario: Scenario) =>
    Effect.gen(function* () {
      const found = yield* findPieces(scenario);
      const artworks = yield* findArtworks(scenario);
      return [
        `Title: ${getScenarioTitle(scenario)}`,
        `Description: ${scenario.description.trim() || "None"}`,
        ...pieces.map((piece) => `${pieceLabels[piece]}: ${found[piece]?.name ?? "None"}`),
        ...artworkSlots.map((slot) => `${artworkSpecs[slot].label}: ${artworks[slot] ?? "None"}`),
      ].join("\n");
    });

  const saveLatest = (id: string, changes: Partial<Scenario>) =>
    Effect.gen(function* () {
      const latest = yield* scenarioStore.get(id);
      if (!latest) return yield* Effect.fail("The scenario was deleted.");
      const edited = { ...latest, ...changes };
      yield* findPieces(edited);
      yield* findArtworks(edited);
      yield* scenarioStore.save(edited);
      return [];
    });

  return ScenarioToolkit.of({
    ListScenarios: () =>
      Effect.map(scenarioStore.list, (list) =>
        list.map((scenario) => ({
          id: scenario.id,
          title: getScenarioTitle(scenario),
          description: scenario.description,
        })),
      ),
    ReadScenario: ({ id }) =>
      Effect.gen(function* () {
        const scenario = yield* scenarioStore.get(id);
        if (!scenario) return yield* Effect.fail(notFound);
        const found = yield* findPieces(scenario);
        return {
          id,
          title: getScenarioTitle(scenario),
          description: scenario.description,
          world: found.worldId,
          protagonist: found.protagonistId,
          narrator: found.narratorId,
          opening: found.openingId,
          campaigns: yield* campaignStore.playedFrom(id),
        };
      }),
    CreateScenario: (input) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const scenario: Scenario = {
          id: randomUUID(),
          title: input.title,
          description: input.description ?? "",
          coverId: null,
          bannerId: null,
          iconId: null,
          worldId: input.worldId ?? null,
          protagonistId: input.protagonistId ?? null,
          narratorId: input.narratorId ?? null,
          openingId: input.openingId ?? null,
        };
        const text = yield* describe(scenario);
        const outcome = yield* approvals.request(
          chatId,
          { _tag: "CreateScenario", title: getScenarioTitle(scenario), text },
          Effect.as(scenarioStore.save(scenario), []),
        );
        const settled = yield* settleOutcome(outcome);
        return { outcome: settled, id: settled === "applied" ? scenario.id : null };
      }),
    EditScenario: ({ id, ...changes }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const scenario = yield* scenarioStore.get(id);
        if (!scenario) return yield* Effect.fail(notFound);
        const outcome = yield* approvals.request(
          chatId,
          {
            _tag: "EditScenario",
            scenarioId: id,
            title: getScenarioTitle(scenario),
            before: yield* describe(scenario),
            after: yield* describe({ ...scenario, ...changes }),
          },
          saveLatest(id, changes),
        );
        return { outcome: yield* settleOutcome(outcome) };
      }),
  });
});

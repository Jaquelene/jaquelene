import { Schema, Struct } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";
import type { AspectRatio } from "#bridge/images.ts";
import { ScenarioDescriptionText, ScenarioTitleText } from "#bridge/scenario-fields.ts";

const ScenarioPieces = Schema.Struct({
  worldId: Schema.NullOr(Schema.String),
  protagonistId: Schema.NullOr(Schema.String),
  narratorId: Schema.NullOr(Schema.String),
  openingId: Schema.NullOr(Schema.String),
});
export type ScenarioPieceKey = keyof typeof ScenarioPieces.Type;
export const scenarioPieceKeys = Struct.keys(ScenarioPieces.fields);

const ScenarioArtwork = Schema.Struct({
  coverId: Schema.NullOr(Schema.String),
  bannerId: Schema.NullOr(Schema.String),
  iconId: Schema.NullOr(Schema.String),
});
export type ScenarioArtwork = typeof ScenarioArtwork.Type;
export const ArtworkSlot = Schema.Literals(Struct.keys(ScenarioArtwork.fields));
export type ArtworkSlot = typeof ArtworkSlot.Type;
export const artworkSlots = ArtworkSlot.literals;

export const artworkSpecs: Record<ArtworkSlot, { label: string; aspectRatio: AspectRatio }> = {
  coverId: { label: "Cover", aspectRatio: "16:9" },
  bannerId: { label: "Banner", aspectRatio: "21:9" },
  iconId: { label: "Icon", aspectRatio: "1:1" },
};

export interface ArtworkOwner extends Partial<ScenarioArtwork> {
  id: string;
  title: string;
}

export const Scenario = Schema.Struct({
  id: Schema.String,
  title: ScenarioTitleText,
  description: ScenarioDescriptionText,
  ...ScenarioArtwork.fields,
  ...ScenarioPieces.fields,
});
export type Scenario = typeof Scenario.Type;

const defaultScenarioTitle = "Untitled scenario";

export function getScenarioTitle({ title }: Pick<Scenario, "title">) {
  return title.trim() || defaultScenarioTitle;
}

export class ScenarioRpcs extends RpcGroup.make(
  Rpc.make("WatchScenarios", { success: Schema.Array(Scenario), stream: true }),
  Rpc.make("GetScenario", { payload: { id: Schema.String }, success: Schema.NullOr(Scenario) }),
  Rpc.make("SaveScenario", { payload: Scenario.fields }),
  Rpc.make("RenameScenario", { payload: { id: Schema.String, title: Schema.String } }),
  Rpc.make("GetKeptScenarioPieces", {
    payload: { scenarioIds: Schema.Array(Schema.String) },
    success: Schema.Array(Schema.String),
  }),
  Rpc.make("DeleteScenarios", { payload: { scenarioIds: Schema.Array(Schema.String) } }),
  Rpc.make("DuplicateScenario", { payload: { scenarioId: Schema.String }, success: Schema.String }),
  Rpc.make("PlayScenario", { payload: { scenarioId: Schema.String }, success: Chat }),
) {}

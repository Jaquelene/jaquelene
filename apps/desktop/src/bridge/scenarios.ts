import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";

const ScenarioPieces = Schema.Struct({
  worldId: Schema.NullOr(Schema.String),
  characterId: Schema.NullOr(Schema.String),
  narratorId: Schema.NullOr(Schema.String),
  openingId: Schema.NullOr(Schema.String),
});
export type ScenarioPiece = keyof typeof ScenarioPieces.Type;

export const Scenario = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  description: Schema.String,
  coverId: Schema.NullOr(Schema.String),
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
  Rpc.make("DeleteScenarios", { payload: { scenarioIds: Schema.Array(Schema.String) } }),
  Rpc.make("PlayScenario", { payload: { scenarioId: Schema.String }, success: Chat }),
) {}

import { linkOptions } from "@tanstack/react-router";
import type { Scenario, ScenarioPiece } from "#bridge/scenarios.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const scenarios = createLiveValue((backend) => backend.WatchScenarios());

export const scenarioPieces: readonly { key: ScenarioPiece; label: string; description: string }[] =
  [
    { key: "worldId", label: "World", description: "Its people, places and rules" },
    { key: "characterId", label: "Your character", description: "Who you play in the story" },
    { key: "narratorId", label: "Narrator", description: "Who tells the story, and how" },
    {
      key: "openingId",
      label: "Opening",
      description: "What you read first, or skip it to start yourself",
    },
  ];

export function scenarioLink(scenarioId: string) {
  return linkOptions({ to: "/scenarios/$scenarioId", params: { scenarioId } });
}

export function saveScenario(scenario: Scenario) {
  return callBackend((backend) => backend.SaveScenario(scenario));
}

export async function createScenario() {
  const id = crypto.randomUUID();
  await saveScenario({
    id,
    title: "",
    description: "",
    worldId: null,
    characterId: null,
    narratorId: null,
    openingId: null,
  });
  return id;
}

export function playScenario(scenarioId: string) {
  return callBackend((backend) => backend.PlayScenario({ scenarioId }));
}

export function deleteScenarios(scenarioIds: string[]) {
  return callBackend((backend) => backend.DeleteScenarios({ scenarioIds }));
}

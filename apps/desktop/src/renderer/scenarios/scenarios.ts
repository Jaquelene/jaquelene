import { toasts } from "@jaquelene/ui/toast";
import { linkOptions } from "@tanstack/react-router";
import { artworkSlots, type Scenario, type ScenarioPiece } from "#bridge/scenarios.ts";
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

const drafts = new Map<string, Scenario>();

export function isBlankScenario(scenario: Scenario) {
  return (
    scenario.title.trim() === "" &&
    scenario.description.trim() === "" &&
    artworkSlots.every((slot) => scenario[slot] === null) &&
    scenarioPieces.every(({ key }) => scenario[key] === null)
  );
}

export function createDraftScenario() {
  const id = crypto.randomUUID();
  drafts.set(id, {
    id,
    title: "",
    description: "",
    coverId: null,
    bannerId: null,
    iconId: null,
    worldId: null,
    characterId: null,
    narratorId: null,
    openingId: null,
  });
  return id;
}

export function forgetDraftScenario(id: string) {
  drafts.delete(id);
}

export async function loadScenario(id: string) {
  return drafts.get(id) ?? (await callBackend((backend) => backend.GetScenario({ id })));
}

export async function saveScenario(scenario: Scenario) {
  if (drafts.has(scenario.id) && isBlankScenario(scenario)) return;
  await callBackend((backend) => backend.SaveScenario(scenario));
  drafts.delete(scenario.id);
}

export function renameScenario(id: string, title: string) {
  callBackend((backend) => backend.RenameScenario({ id, title })).catch(() =>
    toasts.add({ title: "Couldn’t rename the scenario" }),
  );
}

export function deleteScenarios(scenarioIds: string[]) {
  return callBackend((backend) => backend.DeleteScenarios({ scenarioIds }));
}

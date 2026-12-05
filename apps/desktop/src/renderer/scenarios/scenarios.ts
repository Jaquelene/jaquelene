import BookOpen02Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen02Icon";
import MapsIcon from "@hugeicons-pro/core-stroke-rounded/MapsIcon";
import MicVocalIcon from "@hugeicons-pro/core-stroke-rounded/MicVocalIcon";
import UserIcon from "@hugeicons-pro/core-stroke-rounded/UserIcon";
import type { IconSvgElement } from "@hugeicons/react";
import { linkOptions } from "@tanstack/react-router";
import { artworkSlots, type Scenario, type ScenarioPieceKey } from "#bridge/scenarios.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const scenarios = createLiveValue((backend) => backend.WatchScenarios());

export interface ScenarioPiece {
  key: ScenarioPieceKey;
  slug: string;
  label: string;
  description: string;
  icon: IconSvgElement;
}

export const scenarioPieces: readonly ScenarioPiece[] = [
  {
    key: "worldId",
    slug: "world",
    label: "World",
    description: "Its people, places and rules.",
    icon: MapsIcon,
  },
  {
    key: "protagonistId",
    slug: "protagonist",
    label: "Protagonist",
    description: "Who you play in the story.",
    icon: UserIcon,
  },
  {
    key: "narratorId",
    slug: "narrator",
    label: "Narrator",
    description: "Who tells the story, and how.",
    icon: MicVocalIcon,
  },
  {
    key: "openingId",
    slug: "opening",
    label: "Opening",
    description: "What you read first, or leave it empty to begin yourself.",
    icon: BookOpen02Icon,
  },
];

export function scenarioLink(scenarioId: string) {
  return linkOptions({ to: "/scenarios/$scenarioId", params: { scenarioId } });
}

export function scenarioPieceLink(scenarioId: string, { slug }: ScenarioPiece) {
  return linkOptions({ to: "/scenarios/$scenarioId/$piece", params: { scenarioId, piece: slug } });
}

export function scenariosUsing(list: readonly Scenario[], documentId: string) {
  return list.filter((scenario) => scenarioPieces.some(({ key }) => scenario[key] === documentId));
}

export function isSharedPiece(list: readonly Scenario[], scenario: Scenario, piece: ScenarioPiece) {
  const documentId = scenario[piece.key];
  return (
    documentId !== null && scenariosUsing(list, documentId).some(({ id }) => id !== scenario.id)
  );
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
    protagonistId: null,
    narratorId: null,
    openingId: null,
  });
  return id;
}

async function loadScenario(id: string) {
  return drafts.get(id) ?? (await callBackend((backend) => backend.GetScenario({ id })));
}

export type OpenScenario = AutosavedStore<Scenario>;

export async function openScenario(id: string): Promise<OpenScenario | null> {
  const scenario = await loadScenario(id);
  return scenario && createAutosavedStore(scenario, saveScenario);
}

export function updateScenario(open: OpenScenario, changes: Partial<Scenario>) {
  open.set({ ...open.get(), ...changes });
}

export function forgetDraftScenario(id: string) {
  drafts.delete(id);
}

async function saveScenario(scenario: Scenario) {
  if (drafts.has(scenario.id) && isBlankScenario(scenario)) return;
  await callBackend((backend) => backend.SaveScenario(scenario));
  drafts.delete(scenario.id);
}

export function renameScenario(id: string, title: string) {
  return callBackend((backend) => backend.RenameScenario({ id, title }));
}

export function duplicateScenario(scenarioId: string) {
  return callBackend((backend) => backend.DuplicateScenario({ scenarioId }));
}

export function deleteScenarios(scenarioIds: string[]) {
  return callBackend((backend) => backend.DeleteScenarios({ scenarioIds }));
}

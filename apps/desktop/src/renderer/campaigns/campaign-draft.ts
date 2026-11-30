import type { CampaignSetup } from "#bridge/campaigns.ts";
import type { NoteSummary } from "#bridge/notes.ts";
import { createStore } from "#renderer/store.ts";

export type CampaignStep = keyof CampaignSetup | "review";

interface CampaignDraft extends Partial<CampaignSetup> {
  step: CampaignStep;
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = { step: "instructionsId", title: "" };

export const campaignDraft = createStore(emptyCampaignDraft);

export function fillSetup(
  draft: Partial<CampaignSetup>,
  pastSetups: readonly CampaignSetup[],
  notes: readonly NoteSummary[],
): CampaignSetup {
  function findUnused(noteId: string | null | undefined, ...usedIds: unknown[]) {
    const isAvailable = !usedIds.includes(noteId) && notes.some(({ id }) => id === noteId);
    return noteId && isAvailable ? noteId : null;
  }

  const scenarioId = findUnused(draft.scenarioId);
  const lastSetup = pastSetups.at(0);
  const lastScenarioSetup = pastSetups.find((past) => past.scenarioId === scenarioId);

  const instructionsId =
    draft.instructionsId === undefined
      ? findUnused(lastSetup?.instructionsId, scenarioId, draft.firstSceneId)
      : findUnused(draft.instructionsId);
  const firstSceneId =
    draft.firstSceneId === undefined
      ? findUnused(scenarioId && lastScenarioSetup?.firstSceneId, scenarioId, instructionsId)
      : findUnused(draft.firstSceneId);

  return { scenarioId, instructionsId, firstSceneId };
}

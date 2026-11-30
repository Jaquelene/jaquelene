import type { CampaignSetup } from "#bridge/campaigns.ts";
import { createStore } from "#renderer/store.ts";

interface CampaignDraft extends CampaignSetup {
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = {
  title: "",
  scenarioId: null,
  firstSceneId: null,
  instructionsId: null,
};

export const campaignDraft = createStore(emptyCampaignDraft);

export function chooseNote(
  draft: CampaignDraft,
  slot: keyof CampaignSetup,
  noteId: string | null,
  setups: readonly CampaignSetup[],
): CampaignDraft {
  const chosen = { ...draft, [slot]: noteId };
  if (slot !== "scenarioId") return chosen;

  const previous = setups.find(({ scenarioId }) => scenarioId === draft.scenarioId);
  const next = setups.find(({ scenarioId }) => scenarioId === noteId);
  const firstSceneId = draft.firstSceneId === previous?.firstSceneId ? null : draft.firstSceneId;
  const instructionsId =
    draft.instructionsId === previous?.instructionsId ? null : draft.instructionsId;

  return {
    ...chosen,
    firstSceneId: firstSceneId ?? findUnused(next?.firstSceneId, instructionsId),
    instructionsId: instructionsId ?? findUnused(next?.instructionsId, firstSceneId),
  };
}

function findUnused(noteId: string | null | undefined, usedId: string | null) {
  return noteId && noteId !== usedId ? noteId : null;
}

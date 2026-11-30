import type { CampaignSetup } from "#bridge/campaigns.ts";
import { createStore } from "#renderer/store.ts";

interface CampaignDraft extends CampaignSetup {
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = {
  title: "",
  premiseId: null,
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
  const saved =
    slot === "premiseId" ? setups.find(({ premiseId }) => premiseId === noteId) : undefined;
  if (!saved) return chosen;

  const instructionsId =
    chosen.instructionsId ??
    (saved.instructionsId === chosen.firstSceneId ? null : saved.instructionsId);
  const firstSceneId =
    chosen.firstSceneId ?? (saved.firstSceneId === instructionsId ? null : saved.firstSceneId);
  return { ...chosen, instructionsId, firstSceneId };
}

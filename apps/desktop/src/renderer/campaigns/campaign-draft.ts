import type { CampaignSetup } from "#bridge/campaigns.ts";
import type { NoteSummary } from "#bridge/notes.ts";
import { createStore } from "#renderer/store.ts";

export type CampaignStep = keyof CampaignSetup | "name";

interface CampaignDraft extends Partial<CampaignSetup> {
  step: CampaignStep;
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = { step: "name", title: "" };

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

  const worldId = findUnused(draft.worldId);
  const lastSetup = pastSetups.at(0);
  const lastWorldSetup = pastSetups.find((past) => past.worldId === worldId);

  const instructionsId =
    draft.instructionsId === undefined
      ? findUnused(lastSetup?.instructionsId, worldId, draft.openingId)
      : findUnused(draft.instructionsId);
  const openingId =
    draft.openingId === undefined
      ? findUnused(worldId && lastWorldSetup?.openingId, worldId, instructionsId)
      : findUnused(draft.openingId);

  return { worldId, instructionsId, openingId };
}

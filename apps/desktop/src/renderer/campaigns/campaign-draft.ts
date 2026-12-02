import type { CampaignSetup } from "#bridge/campaigns.ts";
import type { EntrySummary } from "#bridge/entries.ts";
import { createStore } from "#renderer/store.ts";

interface CampaignDraft extends Partial<CampaignSetup> {
  step: keyof CampaignSetup | "name";
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = { step: "name", title: "" };

export const campaignDraft = createStore(emptyCampaignDraft);

export function fillSetup(
  draft: Partial<CampaignSetup>,
  pastSetups: readonly CampaignSetup[],
  entries: readonly EntrySummary[],
): CampaignSetup {
  function findUnused(entryId: string | null | undefined, ...usedIds: unknown[]) {
    const isAvailable = !usedIds.includes(entryId) && entries.some(({ id }) => id === entryId);
    return entryId && isAvailable ? entryId : null;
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

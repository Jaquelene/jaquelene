import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { findLastVisited } from "#renderer/visits.ts";

export const campaigns = createLiveValue((backend) => backend.WatchChats({ kind: "campaign" }));

export const campaignCovers = createLiveValue((backend) => backend.WatchCampaignCovers());

export function campaignLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId", params: { campaignId } });
}

export function campaignStatisticsLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId/statistics", params: { campaignId } });
}

export async function findCampaignToOpen(skippedIds: readonly string[] = []) {
  const campaign = findLastVisited(
    (await campaigns.load()).filter(({ id }) => !skippedIds.includes(id)),
  );
  return campaign && campaignLink(campaign.id);
}

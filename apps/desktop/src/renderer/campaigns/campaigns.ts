import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const campaigns = createLiveValue((backend) => backend.WatchChats({ kind: "campaign" }));

export function campaignLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId", params: { campaignId } });
}

export function campaignStatisticsLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId/statistics", params: { campaignId } });
}

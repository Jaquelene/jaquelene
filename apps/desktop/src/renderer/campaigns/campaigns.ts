import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { ArtworkOwner } from "#renderer/scenarios/scenario-art.tsx";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useStore } from "#renderer/store.ts";

export const campaigns = createLiveValue((backend) => backend.WatchChats({ kind: "campaign" }));

export const campaignScenarios = createLiveValue((backend) => backend.WatchCampaignScenarios());

export function useCampaignArtwork() {
  const scenarioIds = useStore(campaignScenarios) ?? {};
  const byId = new Map((useStore(scenarios) ?? []).map((scenario) => [scenario.id, scenario]));
  return (campaign: ArtworkOwner): ArtworkOwner => {
    const scenarioId = scenarioIds[campaign.id];
    return (scenarioId !== undefined && byId.get(scenarioId)) || campaign;
  };
}

export function campaignLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId", params: { campaignId } });
}

export function campaignStatisticsLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId/statistics", params: { campaignId } });
}

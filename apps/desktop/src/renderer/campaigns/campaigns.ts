import { linkOptions } from "@tanstack/react-router";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useStore } from "#renderer/store.ts";

export const campaigns = createLiveValue((backend) => backend.WatchChats({ kind: "campaign" }));

export const campaignScenarios = createLiveValue((backend) => backend.WatchCampaignScenarios());

export function useScenarioOfCampaign() {
  const scenarioIds = useStore(campaignScenarios) ?? {};
  const byId = new Map((useStore(scenarios) ?? []).map((scenario) => [scenario.id, scenario]));
  return (campaignId: string) => {
    const scenarioId = scenarioIds[campaignId];
    return scenarioId === undefined ? undefined : byId.get(scenarioId);
  };
}

export function campaignLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId", params: { campaignId } });
}

export function campaignStatisticsLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId/statistics", params: { campaignId } });
}

import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { CampaignsSidebar } from "#renderer/campaigns/campaigns-sidebar.tsx";
import { campaigns, campaignScenarios } from "#renderer/campaigns/campaigns.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main")({
  staticData: { sidebar: <CampaignsSidebar /> },
  loader: () => Promise.all([campaigns.load(), campaignScenarios.load(), scenarios.load()]),
  component: SectionLayout,
});

import { createFileRoute } from "@tanstack/react-router";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { campaigns, campaignScenarios } from "#renderer/campaigns/campaigns.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main")({
  staticData: { sidebar: <MainSidebar /> },
  loader: () => Promise.all([campaigns.load(), campaignScenarios.load(), scenarios.load()]),
  component: SectionLayout,
});

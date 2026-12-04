import { createFileRoute } from "@tanstack/react-router";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { campaignCovers } from "#renderer/campaigns/campaign-covers.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";

export const Route = createFileRoute("/_main")({
  staticData: { sidebar: <MainSidebar /> },
  loader: () => Promise.all([campaigns.load(), campaignCovers.load()]),
  component: SectionLayout,
});

import { createFileRoute } from "@tanstack/react-router";
import { campaignCovers } from "#renderer/campaigns/campaign-covers.ts";
import { CampaignHome } from "#renderer/campaigns/campaign-home.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { lastPlayed } from "#renderer/statistics/last-played.ts";

export const Route = createFileRoute("/_main/")({
  staticData: { title: "Home" },
  loader: () => Promise.all([campaigns.load(), campaignCovers.load(), lastPlayed.load()]),
  component: CampaignHome,
});

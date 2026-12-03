import { createFileRoute } from "@tanstack/react-router";
import { CampaignHome } from "#renderer/campaigns/campaign-home.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { lastPlayed } from "#renderer/statistics/last-played.ts";

export const Route = createFileRoute("/")({
  staticData: { title: "Home" },
  loader: () => Promise.all([campaigns.load(), lastPlayed.load()]),
  component: CampaignHome,
});

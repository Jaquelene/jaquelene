import { createFileRoute } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";

export const Route = createFileRoute("/_main/campaigns/new")({
  staticData: { title: "New campaign" },
  loader: () => assets.load(),
  component: NewCampaignPage,
});

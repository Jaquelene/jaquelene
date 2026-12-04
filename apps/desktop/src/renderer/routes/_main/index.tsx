import { createFileRoute, redirect } from "@tanstack/react-router";
import { findCampaignToOpen } from "#renderer/campaigns/campaigns.ts";
import { NoCampaigns } from "#renderer/campaigns/no-campaigns.tsx";

export const Route = createFileRoute("/_main/")({
  staticData: { title: "Campaigns" },
  beforeLoad: async () => {
    const link = await findCampaignToOpen();
    if (link) throw redirect({ ...link, replace: true });
  },
  component: NoCampaigns,
});

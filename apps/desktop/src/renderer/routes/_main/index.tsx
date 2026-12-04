import { createFileRoute, redirect } from "@tanstack/react-router";
import { findCampaignToOpen } from "#renderer/campaigns/campaign-to-open.ts";
import { NoCampaigns } from "#renderer/campaigns/no-campaigns.tsx";

export const Route = createFileRoute("/_main/")({
  staticData: { title: "Campaigns" },
  beforeLoad: async ({ buildLocation }) => {
    const link = await findCampaignToOpen((option) => buildLocation(option).href);
    if (link) throw redirect({ ...link, replace: true });
  },
  component: NoCampaigns,
});

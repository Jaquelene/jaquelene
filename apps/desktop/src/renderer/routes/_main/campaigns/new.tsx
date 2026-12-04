import { createFileRoute } from "@tanstack/react-router";
import { campaignSetups } from "#renderer/campaigns/campaigns.ts";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/_main/campaigns/new")({
  staticData: { title: "New campaign" },
  gcTime: 0,
  loader: async () => {
    const [pastSetups] = await Promise.all([campaignSetups.load(), documents.load()]);
    return pastSetups;
  },
  component: NewCampaign,
});

function NewCampaign() {
  const loadedSetups = Route.useLoaderData();
  return <NewCampaignPage pastSetups={useStore(campaignSetups) ?? loadedSetups} />;
}

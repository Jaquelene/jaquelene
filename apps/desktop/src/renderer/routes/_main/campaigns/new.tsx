import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";
import { documents } from "#renderer/documents/documents.ts";

export const Route = createFileRoute("/_main/campaigns/new")({
  staticData: { title: "New campaign" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [pastSetups] = await Promise.all([
      callBackend((backend) => backend.GetCampaignSetups(), signal),
      documents.load(),
    ]);
    return pastSetups;
  },
  component: NewCampaign,
});

function NewCampaign() {
  return <NewCampaignPage pastSetups={Route.useLoaderData()} />;
}

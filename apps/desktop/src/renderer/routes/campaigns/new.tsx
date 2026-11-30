import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignDraft, fillSetup } from "#renderer/campaigns/campaign-draft.ts";
import { loadCampaignPreview } from "#renderer/campaigns/campaign-preview.ts";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";
import { notes } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/campaigns/new")({
  staticData: { title: "New campaign" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [pastSetups] = await Promise.all([
      callBackend((backend) => backend.GetCampaignSetups(), signal),
      notes.load(),
    ]);
    const setup = fillSetup(campaignDraft.get(), pastSetups, notes.get() ?? []);
    return { pastSetups, loadedPreview: await loadCampaignPreview(setup, signal) };
  },
  component: NewCampaign,
});

function NewCampaign() {
  return <NewCampaignPage {...Route.useLoaderData()} />;
}

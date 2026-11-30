import { createFileRoute } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";
import { notes } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/campaigns/new")({
  staticData: { title: "New campaign" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [pastSetups, excerpts] = await Promise.all([
      callBackend((backend) => backend.GetCampaignSetups(), signal),
      callBackend((backend) => backend.GetNoteExcerpts(), signal),
      notes.load(),
    ]);
    return { pastSetups, excerpts };
  },
  component: NewCampaign,
});

function NewCampaign() {
  return <NewCampaignPage {...Route.useLoaderData()} />;
}

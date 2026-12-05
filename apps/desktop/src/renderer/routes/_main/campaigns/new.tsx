import { createFileRoute } from "@tanstack/react-router";
import { NewCampaignPage } from "#renderer/campaigns/new-campaign-page.tsx";
import { imageFiles } from "#renderer/images/images.ts";

export const Route = createFileRoute("/_main/campaigns/new")({
  staticData: { title: "New campaign" },
  loader: () => imageFiles.load(),
  component: NewCampaignPage,
});

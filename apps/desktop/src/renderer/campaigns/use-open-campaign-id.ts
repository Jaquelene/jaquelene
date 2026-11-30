import { useParams } from "@tanstack/react-router";

export function useOpenCampaignId() {
  return useParams({ strict: false, select: ({ campaignId }) => campaignId });
}

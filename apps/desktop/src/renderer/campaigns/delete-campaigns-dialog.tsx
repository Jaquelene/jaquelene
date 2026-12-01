import { useNavigate } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteCampaignsPrompt = createDeletePrompt("campaign");

export function DeleteCampaignsDialog() {
  const navigate = useNavigate();
  const openId = useOpenCampaignId();

  async function deleteCampaigns(campaignIds: string[]) {
    if (openId !== undefined && campaignIds.includes(openId)) {
      await navigate({ to: "/", replace: true });
    }
    await callBackend((backend) => backend.DeleteChats({ chatIds: campaignIds }));
    forgetDrafts(campaignIds);
  }

  return <DeleteDialog deletePrompt={deleteCampaignsPrompt} onDelete={deleteCampaigns} />;
}

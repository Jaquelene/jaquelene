import { useRouter } from "@tanstack/react-router";
import { matchHref } from "#renderer/app-shell/match-href.ts";
import { forgetSectionPages } from "#renderer/app-shell/section-pages.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { findCampaignToOpen } from "#renderer/campaigns/campaign-to-open.ts";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteCampaignsPrompt = createDeletePrompt("campaign");

export function DeleteCampaignsDialog() {
  const router = useRouter();
  const openId = useOpenCampaignId();

  async function deleteCampaigns(campaignIds: string[]) {
    if (openId !== undefined && campaignIds.includes(openId)) {
      const next = await findCampaignToOpen((link) => router.buildLocation(link).href, campaignIds);
      await router.navigate({ ...(next ?? { to: "/campaigns/new" }), replace: true });
    }
    await callBackend((backend) => backend.DeleteChats({ chatIds: campaignIds }));
    forgetDrafts(campaignIds);
    forgetSectionPages((href) => {
      const [, { campaignId }] = matchHref(router, href);
      return campaignIds.some((id) => id === campaignId);
    });
  }

  return <DeleteDialog deletePrompt={deleteCampaignsPrompt} onDelete={deleteCampaigns} />;
}

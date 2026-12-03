import type { PageNameProps } from "#renderer/app-shell/page-name.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStore } from "#renderer/store.ts";

export function CampaignTitle() {
  const openId = useOpenCampaignId();
  const campaign = useStore(campaigns)?.find(({ id }) => id === openId);
  return (
    campaign && (
      <ItemTitle id={campaign.id} name={campaign.title} deletePrompt={deleteCampaignsPrompt} />
    )
  );
}

export function CampaignPageName({ params, children }: PageNameProps) {
  return children(useStore(campaigns)?.find(({ id }) => id === params.campaignId)?.title);
}

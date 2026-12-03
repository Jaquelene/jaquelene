import type { PageNameProps } from "#renderer/app-shell/page-name.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStoreSelection } from "#renderer/store.ts";

function useCampaign(campaignId: string | undefined) {
  return useStoreSelection(campaigns, (list) => list?.find(({ id }) => id === campaignId));
}

export function CampaignTitle() {
  const campaign = useCampaign(useOpenCampaignId());
  return (
    campaign && (
      <ItemTitle id={campaign.id} name={campaign.title} deletePrompt={deleteCampaignsPrompt} />
    )
  );
}

export function CampaignPageName({ params, children }: PageNameProps) {
  return children(useCampaign(params.campaignId)?.title);
}

export function CampaignStatisticsPageName({ params, children }: PageNameProps) {
  const title = useCampaign(params.campaignId)?.title;
  return children(title && `${title} statistics`);
}

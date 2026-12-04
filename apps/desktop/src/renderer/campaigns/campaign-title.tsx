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

import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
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

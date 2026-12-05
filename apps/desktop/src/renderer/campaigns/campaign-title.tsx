import { campaignCommands } from "#renderer/campaigns/campaign-commands.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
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
      <ItemTitle
        item={{ id: campaign.id, name: campaign.title }}
        name={campaign.title}
        commands={campaignCommands}
      />
    )
  );
}

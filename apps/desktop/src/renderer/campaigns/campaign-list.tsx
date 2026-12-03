import type { RefObject } from "react";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function CampaignList({ focusWhenEmpty }: Props) {
  const list = useStore(campaigns) ?? [];

  return (
    <SelectableList
      label="Campaigns"
      showsLabel
      items={list.map(({ id, title }) => ({ id, name: title }))}
      openId={useOpenCampaignId()}
      getLink={campaignLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteCampaignsPrompt}
    />
  );
}

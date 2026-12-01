import { linkOptions } from "@tanstack/react-router";
import type { RefObject } from "react";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { chats } from "#renderer/chats/chats.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

function getLink(campaignId: string) {
  return linkOptions({ to: "/campaigns/$campaignId", params: { campaignId } });
}

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function CampaignList({ focusWhenEmpty }: Props) {
  const list = useStore(chats) ?? [];

  return (
    <SelectableList
      label="Campaigns"
      showsLabel
      items={list.map(({ id, title }) => ({ id, name: title }))}
      openId={useOpenCampaignId()}
      getLink={getLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteCampaignsPrompt}
    />
  );
}

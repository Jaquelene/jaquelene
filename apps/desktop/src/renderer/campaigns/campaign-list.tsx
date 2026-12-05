import type { RefObject } from "react";
import { campaignCommands } from "#renderer/campaigns/campaign-commands.ts";
import { campaignLink, campaigns, useCampaignArtwork } from "#renderer/campaigns/campaigns.ts";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { useChatAge } from "#renderer/chats/use-chat-age.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function CampaignList({ focusWhenEmpty }: Props) {
  const list = useStore(campaigns) ?? [];
  const artworkOf = useCampaignArtwork();
  const chatAge = useChatAge();
  const openId = useOpenCampaignId();

  return (
    <SelectableList
      label="Campaigns"
      showsLabel
      items={list.map((campaign) => ({
        id: campaign.id,
        name: campaign.title,
        detail: chatAge(campaign),
      }))}
      openId={openId}
      getLink={campaignLink}
      focusWhenEmpty={focusWhenEmpty}
      commands={campaignCommands}
      renderItem={({ id, name }) => ({
        content: (
          <>
            <ScenarioArt owner={artworkOf({ id, title: name })} slot="iconId" size="small" />
            <span className="truncate">{name}</span>
          </>
        ),
      })}
    />
  );
}

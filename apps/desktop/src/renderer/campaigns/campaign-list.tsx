import type { RefObject } from "react";
import { CampaignSpotlight } from "#renderer/campaigns/campaign-spotlight.tsx";
import { campaignLink, campaigns, useScenarioOfCampaign } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { useChatAge } from "#renderer/chats/use-chat-age.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useStore } from "#renderer/store.ts";

const spotlightClassName =
  "relative my-1 h-36 items-end overflow-hidden rounded-xl p-0 ring-1 ring-accent/60 data-selected:ring-2 data-selected:ring-foreground/70";

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function CampaignList({ focusWhenEmpty }: Props) {
  const list = useStore(campaigns) ?? [];
  const scenarioOf = useScenarioOfCampaign();
  const chatAge = useChatAge();
  const openId = useOpenCampaignId();

  return (
    <SelectableList
      label="Campaigns"
      showsLabel
      items={list.map((campaign) => ({
        id: campaign.id,
        name: campaign.title,
        detail: campaign.id === openId ? undefined : chatAge(campaign),
      }))}
      openId={openId}
      getLink={campaignLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteCampaignsPrompt}
      renderItem={({ id, name }) =>
        id === openId
          ? {
              className: spotlightClassName,
              content: (
                <CampaignSpotlight name={name} owner={scenarioOf(id) ?? { id, title: name }} />
              ),
            }
          : {
              content: (
                <>
                  <ScenarioArt
                    owner={scenarioOf(id) ?? { id, title: name }}
                    slot="iconId"
                    size="small"
                  />
                  <span className="truncate">{name}</span>
                </>
              ),
            }
      }
    />
  );
}

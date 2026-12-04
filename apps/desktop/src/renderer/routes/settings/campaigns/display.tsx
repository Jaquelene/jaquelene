import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { campaignShowThinking } from "#renderer/campaigns/campaign-display.ts";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";

export const Route = createFileRoute("/settings/campaigns/display")({
  staticData: { title: "Campaign display" },
  component: CampaignDisplay,
});

function CampaignDisplay() {
  return (
    <Item.Group>
      <ShowThinkingItem preference={campaignShowThinking} />
    </Item.Group>
  );
}

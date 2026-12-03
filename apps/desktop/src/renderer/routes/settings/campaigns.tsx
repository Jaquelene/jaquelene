import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { campaignShowThinking } from "#renderer/campaigns/campaign-display.ts";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";

export const Route = createFileRoute("/settings/campaigns")({
  staticData: { title: "Campaigns" },
  component: Campaigns,
});

function Campaigns() {
  return (
    <Item.Group>
      <ShowThinkingItem preference={campaignShowThinking} />
    </Item.Group>
  );
}

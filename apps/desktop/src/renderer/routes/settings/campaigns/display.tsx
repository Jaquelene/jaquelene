import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { displaySettings } from "#bridge/display.ts";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";

export const Route = createFileRoute("/settings/campaigns/display")({
  staticData: { title: "Campaign display" },
  component: CampaignDisplay,
});

function CampaignDisplay() {
  return (
    <Item.Group>
      <ShowThinkingItem setting={displaySettings.showThinking.campaign} />
    </Item.Group>
  );
}

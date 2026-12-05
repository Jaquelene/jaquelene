import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { displaySettings } from "#bridge/display.ts";
import { campaignShowThinking } from "#renderer/campaigns/campaign-display.ts";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";
import { OverriddenIn } from "#renderer/settings/overridden-in.tsx";

export const Route = createFileRoute("/settings/campaigns/display")({
  staticData: { title: "Campaign display" },
  component: CampaignDisplay,
});

function CampaignDisplay() {
  return (
    <Item.Group>
      <ShowThinkingItem
        preference={campaignShowThinking}
        note={<OverriddenIn setting={displaySettings.showThinking.campaign} />}
      />
    </Item.Group>
  );
}

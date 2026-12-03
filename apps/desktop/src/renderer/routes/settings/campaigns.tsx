import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { campaignShowsThinking } from "#renderer/campaigns/campaign-display.ts";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";

export const Route = createFileRoute("/settings/campaigns")({
  staticData: { title: "Campaigns" },
  component: Campaigns,
});

function Campaigns() {
  return (
    <Item.Group>
      <PreferenceSwitchItem
        preference={campaignShowsThinking}
        label="Show thinking"
        description="See how the model worked out its reply"
      />
    </Item.Group>
  );
}

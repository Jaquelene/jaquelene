import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { campaignSettings } from "#renderer/campaigns/campaign-settings.ts";
import { LinkedDocumentsItem } from "#renderer/campaigns/linked-documents-item.tsx";
import { ContextSettings, loadContextSettings } from "#renderer/compaction/context-settings.tsx";

export const Route = createFileRoute("/settings/campaigns/context")({
  staticData: { title: "Campaign context" },
  loader: () => Promise.all([loadContextSettings("campaign"), campaignSettings.load()]),
  component: CampaignContext,
});

function CampaignContext() {
  return (
    <ContextSettings kind="campaign">
      <Item.Section>
        <Item.SectionTitle>Documents</Item.SectionTitle>
        <Item.Group>
          <LinkedDocumentsItem />
        </Item.Group>
      </Item.Section>
    </ContextSettings>
  );
}

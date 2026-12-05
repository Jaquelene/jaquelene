import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { LinkedDocumentsItem } from "#renderer/campaigns/linked-documents-item.tsx";
import { ContextSettings } from "#renderer/compaction/context-settings.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { RecallSection } from "#renderer/recall/recall-section.tsx";

export const Route = createFileRoute("/settings/campaigns/context")({
  staticData: { title: "Campaign context" },
  loader: providers.load,
  component: CampaignContext,
});

function CampaignContext() {
  return (
    <ContextSettings kind="campaign">
      <RecallSection />
      <Item.Section>
        <Item.SectionTitle>Documents</Item.SectionTitle>
        <Item.Group>
          <LinkedDocumentsItem />
        </Item.Group>
      </Item.Section>
    </ContextSettings>
  );
}

import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { LinkedDocumentsItem } from "#renderer/campaigns/linked-documents-item.tsx";
import { CompactionSection } from "#renderer/compaction/compaction-section.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { RecallSection } from "#renderer/recall/recall-section.tsx";
import { loadSettings } from "#renderer/settings/setting-store.ts";

export const Route = createFileRoute("/settings/campaigns/context")({
  staticData: { title: "Campaign context" },
  loader: () => Promise.all([providers.load(), loadSettings()]),
  component: CampaignContext,
});

function CampaignContext() {
  return (
    <Item.Sections>
      <CompactionSection />
      <RecallSection />
      <Item.Section>
        <Item.SectionTitle>Documents</Item.SectionTitle>
        <Item.Group>
          <LinkedDocumentsItem />
        </Item.Group>
      </Item.Section>
    </Item.Sections>
  );
}

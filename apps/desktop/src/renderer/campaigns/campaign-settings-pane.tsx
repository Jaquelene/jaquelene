import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { displaySettings } from "#bridge/display.ts";
import { DocumentsSection } from "#renderer/campaigns/documents-section.tsx";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";
import { CompactionSection } from "#renderer/compaction/compaction-section.tsx";
import { RecallSection } from "#renderer/recall/recall-section.tsx";

export const campaignSettingsLabel = "Campaign settings";

export function CampaignSettingsPane() {
  return (
    <>
      <header className="flex h-11 shrink-0 items-center border-b border-line px-3.5">
        <h2 className="font-medium">{campaignSettingsLabel}</h2>
      </header>
      <ScrollArea className="min-h-0 flex-1" contentClassName="px-3.5 py-4">
        <Item.Sections>
          <CompactionSection />
          <RecallSection />
          <DocumentsSection />
          <Item.Section>
            <Item.SectionTitle>Display</Item.SectionTitle>
            <Item.Group>
              <ShowThinkingItem setting={displaySettings.showThinking.campaign} />
            </Item.Group>
          </Item.Section>
        </Item.Sections>
      </ScrollArea>
    </>
  );
}

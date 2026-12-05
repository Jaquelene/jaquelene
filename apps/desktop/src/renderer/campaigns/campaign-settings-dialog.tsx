import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { displaySettings } from "#bridge/display.ts";
import { DocumentsSection } from "#renderer/campaigns/documents-section.tsx";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";
import { CompactionSection } from "#renderer/compaction/compaction-section.tsx";
import { RecallSection } from "#renderer/recall/recall-section.tsx";
import { type CampaignScope, useHasOverrides } from "#renderer/settings/settings-scope.tsx";

export function CampaignSettingsSummary({ scope }: { scope: CampaignScope }) {
  return useHasOverrides(scope) ? "Custom" : "Default";
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CampaignSettingsDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="flex max-h-[calc(100%-4rem)] w-160 flex-col">
        <Dialog.Title>Campaign settings</Dialog.Title>
        <Item.Sections className="min-h-0 overflow-y-auto px-5 pb-5">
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
      </Dialog.Content>
    </Dialog.Root>
  );
}

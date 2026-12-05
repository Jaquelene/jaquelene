import { Item } from "@jaquelene/ui/item";
import { RecallAmount } from "#bridge/recall.ts";
import { compactionSettings } from "#renderer/compaction/compaction-settings.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { amountLabels, recallSettings } from "#renderer/recall/recall-settings.ts";
import { useStore } from "#renderer/store.ts";

export function RecallSection() {
  const isCompacting = useStore(compactionSettings.campaign.enabled);
  const isRecalling = useStore(recallSettings.enabled);

  return (
    <Item.RevealSection open={isCompacting}>
      <Item.SectionTitle>Recall</Item.SectionTitle>
      <Item.Group>
        <PreferenceSwitchItem
          preference={recallSettings.enabled}
          label="Recall compacted messages"
          description="Before each reply, passages related to your latest message come back from what compaction summarized"
        />
        <Item.RevealItems open={isRecalling}>
          <PreferenceSelectItem
            preference={recallSettings.amount}
            label="How much to recall"
            description="More brings back more detail, but each reply costs more"
            options={RecallAmount.literals}
            getLabel={(amount) => amountLabels[amount]}
          />
        </Item.RevealItems>
      </Item.Group>
    </Item.RevealSection>
  );
}

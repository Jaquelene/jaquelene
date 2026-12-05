import { Item } from "@jaquelene/ui/item";
import { RecallAmount, recallSettings } from "#bridge/recall.ts";
import { compactionStores } from "#renderer/compaction/compaction-settings.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { amountLabels, recallStores } from "#renderer/recall/recall-settings.ts";
import { OverriddenIn } from "#renderer/settings/overridden-in.tsx";
import { useStore } from "#renderer/store.ts";

export function RecallSection() {
  const isCompacting = useStore(compactionStores.enabled);
  const isRecalling = useStore(recallStores.enabled);

  return (
    <Item.RevealSection open={isCompacting}>
      <Item.SectionTitle>Recall</Item.SectionTitle>
      <Item.Group>
        <PreferenceSwitchItem
          preference={recallStores.enabled}
          label="Recall compacted messages"
          description="Before each reply, passages related to your latest message come back from what compaction summarized"
          note={<OverriddenIn setting={recallSettings.enabled} />}
        />
        <Item.RevealItems open={isRecalling}>
          <PreferenceSelectItem
            preference={recallStores.amount}
            label="How much to recall"
            description="More brings back more detail, but each reply costs more"
            note={<OverriddenIn setting={recallSettings.amount} />}
            options={RecallAmount.literals}
            getLabel={(amount) => amountLabels[amount]}
          />
        </Item.RevealItems>
      </Item.Group>
    </Item.RevealSection>
  );
}

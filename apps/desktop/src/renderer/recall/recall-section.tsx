import { Item } from "@jaquelene/ui/item";
import { compactionSettings } from "#bridge/compaction.ts";
import { RecallAmount, recallSettings } from "#bridge/recall.ts";
import { amountLabels } from "#renderer/recall/recall-settings.ts";
import { SettingSelect, SettingSwitch } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function RecallSection() {
  const isCompacting = useSetting(compactionSettings.enabled).value;
  const isRecalling = useSetting(recallSettings.enabled).value;

  return (
    <Item.RevealSection open={isCompacting}>
      <Item.SectionTitle>Recall</Item.SectionTitle>
      <Item.Group>
        <SettingSwitch
          setting={recallSettings.enabled}
          label="Recall compacted messages"
          description="Before each reply, passages related to your latest message come back from what compaction summarized"
        />
        <Item.RevealItems open={isRecalling}>
          <SettingSelect
            setting={recallSettings.amount}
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

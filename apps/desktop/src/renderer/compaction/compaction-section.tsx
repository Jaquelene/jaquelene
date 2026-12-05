import { Item } from "@jaquelene/ui/item";
import { compactionSettings, CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import { recentLabels, thresholdLabels } from "#renderer/compaction/compaction-settings.ts";
import { InstructionsItem } from "#renderer/compaction/instructions-item.tsx";
import { useAllowedProviders } from "#renderer/models/model-choice.ts";
import { ModelSettingItems } from "#renderer/models/model-setting-items.tsx";
import { SettingSelect, SettingSwitch } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function CompactionSection() {
  const isCompacting = useSetting(compactionSettings.enabled).value;
  const campaignProviders = useAllowedProviders("campaign");

  return (
    <Item.Section>
      <Item.SectionTitle>Compaction</Item.SectionTitle>
      <Item.Group>
        <SettingSwitch
          setting={compactionSettings.enabled}
          label="Compact long chats"
          description="When a chat outgrows its model, earlier messages are replaced with a summary"
        />
        <Item.RevealItems open={isCompacting}>
          <SettingSelect
            setting={compactionSettings.threshold}
            label="Compact when context is"
            description="Later keeps more word for word, but each reply costs more"
            options={CompactionThreshold.literals}
            getLabel={(threshold) => thresholdLabels[threshold]}
          />
          <SettingSelect
            setting={compactionSettings.recent}
            label="Recent messages kept word for word"
            description="How much of the latest conversation is never compacted"
            options={RecentLength.literals}
            getLabel={(recent) => recentLabels[recent]}
          />
          <ModelSettingItems
            setting={compactionSettings.model}
            providers={campaignProviders}
            automaticDescription="Automatic uses the campaign’s own model"
            modelDescription="Writes the summaries. Pick a cheaper one to save usage"
          />
          <InstructionsItem />
        </Item.RevealItems>
      </Item.Group>
    </Item.Section>
  );
}

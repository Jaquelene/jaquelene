import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { compactionSettings, CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { recentLabels, thresholdLabels } from "#renderer/compaction/compaction-settings.ts";
import { InstructionsItem } from "#renderer/compaction/instructions-item.tsx";
import { findOption, useAllowedProviders } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { SettingItem, SettingSelect, SettingSwitch } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

const chatsOwnModel = "Chat’s own model";

export function CompactionSection() {
  const isCompacting = useSetting(compactionSettings.enabled).value;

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
          <ModelItem />
          <InstructionsItem />
        </Item.RevealItems>
      </Item.Group>
    </Item.Section>
  );
}

function ModelItem() {
  const list = useAllowedProviders("campaign");
  const optionOf = (choice: ModelChoice | null) => (choice ? findOption(list, choice) : undefined);

  return (
    <SettingItem
      setting={compactionSettings.model}
      label="Model"
      description="Writes the summaries. Pick a cheaper one to save usage"
      format={(choice) => optionOf(choice)?.model.name ?? chatsOwnModel}
    >
      {({ value, set }) => {
        const selected = optionOf(value);
        return (
          <>
            <ModelPicker
              modelSelection={{ providers: list, selected, choose: set }}
              emptyLabel={chatsOwnModel}
            />
            {selected && (
              <IconButton aria-label="Use the chat’s own model" onClick={() => set(null)}>
                <HugeiconsIcon icon={Cancel01Icon} />
              </IconButton>
            )}
          </>
        );
      }}
    </SettingItem>
  );
}

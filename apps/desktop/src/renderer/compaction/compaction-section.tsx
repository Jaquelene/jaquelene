import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { compactionSettings, CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import {
  compactionStores,
  recentLabels,
  thresholdLabels,
} from "#renderer/compaction/compaction-settings.ts";
import { InstructionsItem } from "#renderer/compaction/instructions-item.tsx";
import { findOption, useAllowedProviders } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { usePreference } from "#renderer/preferences/preference.ts";
import { OverriddenIn } from "#renderer/settings/overridden-in.tsx";
import { useStore } from "#renderer/store.ts";

export function CompactionSection() {
  const isCompacting = useStore(compactionStores.enabled);

  return (
    <Item.Section>
      <Item.SectionTitle>Compaction</Item.SectionTitle>
      <Item.Group>
        <PreferenceSwitchItem
          preference={compactionStores.enabled}
          label="Compact long chats"
          description="When a chat outgrows its model, earlier messages are replaced with a summary"
          note={<OverriddenIn setting={compactionSettings.enabled} />}
        />
        <Item.RevealItems open={isCompacting}>
          <PreferenceSelectItem
            preference={compactionStores.threshold}
            label="Compact when context is"
            description="Later keeps more word for word, but each reply costs more"
            note={<OverriddenIn setting={compactionSettings.threshold} />}
            options={CompactionThreshold.literals}
            getLabel={(threshold) => thresholdLabels[threshold]}
          />
          <PreferenceSelectItem
            preference={compactionStores.recent}
            label="Recent messages kept word for word"
            description="How much of the latest conversation is never compacted"
            note={<OverriddenIn setting={compactionSettings.recent} />}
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
  const [model, setModel] = usePreference(compactionStores.model);
  const selected = model ? findOption(list, model) : undefined;

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          Model
        </Item.Label>
        <Item.Description>Writes the summaries. Pick a cheaper one to save usage</Item.Description>
      </Item.Content>
      <Item.Control>
        <ModelPicker
          modelSelection={{
            providers: list,
            selected,
            choose: setModel,
          }}
          emptyLabel="Chat’s own model"
        />
        {selected && (
          <IconButton aria-label="Use the chat’s own model" onClick={() => setModel(null)}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </IconButton>
        )}
      </Item.Control>
    </Item.Root>
  );
}

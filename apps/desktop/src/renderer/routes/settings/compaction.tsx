import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { ChatKind } from "#bridge/chats.ts";
import { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import {
  compactionEnabled,
  compactionModel,
  compactionRecent,
  compactionThreshold,
  loadCompactionSettings,
  recentLabels,
  thresholdLabels,
} from "#renderer/compaction/compaction-settings.ts";
import { InstructionsItem } from "#renderer/compaction/instructions-item.tsx";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { usePreference } from "#renderer/preferences/preference.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/compaction")({
  staticData: { title: "Compaction" },
  preload: false,
  loader: () => Promise.all([providers.load(), loadCompactionSettings()]),
  component: Compaction,
});

function Compaction() {
  const enabled = useStore(compactionEnabled);

  return (
    <Item.Sections>
      <Item.Group>
        <PreferenceSwitchItem
          preference={compactionEnabled}
          label="Summarize long chats"
          description="When a chat outgrows its model, earlier messages are replaced with a summary"
        />
        {enabled && (
          <>
            <PreferenceSelectItem
              preference={compactionThreshold}
              label="Summarize when context is"
              description="Later keeps more word for word, but each reply costs more"
              options={CompactionThreshold.literals}
              getLabel={(threshold) => thresholdLabels[threshold]}
            />
            <PreferenceSelectItem
              preference={compactionRecent}
              label="Recent messages kept word for word"
              description="How much of the latest conversation is never summarized"
              options={RecentLength.literals}
              getLabel={(recent) => recentLabels[recent]}
            />
            <ModelItem />
          </>
        )}
      </Item.Group>
      {enabled && (
        <Item.Section>
          <Item.SectionTitle>Summary instructions</Item.SectionTitle>
          <Item.Group>
            {ChatKind.literals.map((kind) => (
              <InstructionsItem key={kind} kind={kind} />
            ))}
          </Item.Group>
        </Item.Section>
      )}
    </Item.Sections>
  );
}

function ModelItem() {
  const list = useStore(providers) ?? [];
  const [model, setModel] = usePreference(compactionModel);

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
            selected: model ? findOption(list, model) : undefined,
            choose: setModel,
          }}
          emptyLabel="Chat’s own model"
        />
        {model && (
          <IconButton aria-label="Use the chat’s own model" onClick={() => setModel(null)}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </IconButton>
        )}
      </Item.Control>
    </Item.Root>
  );
}

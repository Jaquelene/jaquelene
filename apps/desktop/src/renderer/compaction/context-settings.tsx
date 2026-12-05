import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import type { ChatKind } from "#bridge/chats.ts";
import { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import { providerKinds } from "#bridge/providers.ts";
import { RecallAmount } from "#bridge/recall.ts";
import {
  compactionSettings,
  recentLabels,
  thresholdLabels,
} from "#renderer/compaction/compaction-settings.ts";
import { InstructionsItem } from "#renderer/compaction/instructions-item.tsx";
import { findOption, useAllowedProviders } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { usePreference } from "#renderer/preferences/preference.ts";
import { providers } from "#renderer/providers/providers.ts";
import { amountLabels, recallSettings } from "#renderer/recall/recall-settings.ts";
import { useStore } from "#renderer/store.ts";

const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

export function loadContextSettings(kind: ChatKind) {
  return Promise.all([
    providers.load(),
    compactionSettings[kind].load(),
    recallSettings[kind].load(),
  ]);
}

function useHarnessNames(kind: ChatKind) {
  const names = useAllowedProviders(kind)
    .filter(({ id }) => providerKinds[id] === "harness")
    .map(({ name }) => name);
  return names.length > 0 ? listFormat.format(names) : null;
}

function withNote(description: string, note: string | null) {
  return note ? `${description}. ${note}` : description;
}

interface Props {
  kind: ChatKind;
  children?: ReactNode;
}

export function ContextSettings({ kind, children }: Props) {
  const compaction = compactionSettings[kind];
  const recall = recallSettings[kind];
  const harnesses = useHarnessNames(kind);
  const isCompacting = useStore(compaction.enabled);
  const isRecalling = useStore(recall.enabled);

  return (
    <Item.Sections>
      <Item.Section>
        <Item.SectionTitle>Compaction</Item.SectionTitle>
        <Item.Group>
          <PreferenceSwitchItem
            preference={compaction.enabled}
            label="Compact long chats"
            description={withNote(
              "When a chat outgrows its model, earlier messages are replaced with a summary",
              harnesses &&
                `${harnesses} compact their own chats and use this only when a chat restarts`,
            )}
          />
          {isCompacting && (
            <>
              <PreferenceSelectItem
                preference={compaction.threshold}
                label="Compact when context is"
                description="Later keeps more word for word, but each reply costs more"
                options={CompactionThreshold.literals}
                getLabel={(threshold) => thresholdLabels[threshold]}
              />
              <PreferenceSelectItem
                preference={compaction.recent}
                label="Recent messages kept word for word"
                description="How much of the latest conversation is never compacted"
                options={RecentLength.literals}
                getLabel={(recent) => recentLabels[recent]}
              />
              <ModelItem kind={kind} />
              <InstructionsItem kind={kind} />
            </>
          )}
        </Item.Group>
      </Item.Section>
      {isCompacting && (
        <Item.Section>
          <Item.SectionTitle>Recall</Item.SectionTitle>
          <Item.Group>
            <PreferenceSwitchItem
              preference={recall.enabled}
              label="Recall compacted messages"
              description={withNote(
                "Before each reply, passages related to your latest message come back from what compaction summarized",
                harnesses && `Not used with ${harnesses}, which keep their own context`,
              )}
            />
            {isRecalling && (
              <PreferenceSelectItem
                preference={recall.amount}
                label="How much to recall"
                description="More brings back more detail, but each reply costs more"
                options={RecallAmount.literals}
                getLabel={(amount) => amountLabels[amount]}
              />
            )}
          </Item.Group>
        </Item.Section>
      )}
      {children}
    </Item.Sections>
  );
}

function ModelItem({ kind }: { kind: ChatKind }) {
  const list = useAllowedProviders(kind);
  const [model, setModel] = usePreference(compactionSettings[kind].model);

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

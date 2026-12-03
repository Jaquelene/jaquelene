import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { ChatKind } from "#bridge/chats.ts";
import { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import { RecallAmount } from "#bridge/recall.ts";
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
import {
  amountLabels,
  loadRecallSettings,
  recallAmount,
  recallEnabled,
} from "#renderer/recall/recall-settings.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/context")({
  staticData: { title: "Context" },
  preload: false,
  loader: () => Promise.all([providers.load(), loadCompactionSettings(), loadRecallSettings()]),
  component: Context,
});

const listFormat = new Intl.ListFormat("en", { type: "conjunction" });

function useSessionProviders() {
  const list = useStore(providers) ?? [];
  const names = list.filter(({ kind }) => kind === "session").map(({ name }) => name);
  return names.length > 0 ? listFormat.format(names) : null;
}

function withNote(description: string, note: string | null) {
  return note ? `${description}. ${note}` : description;
}

function Context() {
  const sessionProviders = useSessionProviders();
  const isCompacting = useStore(compactionEnabled);
  const isRecalling = useStore(recallEnabled);

  return (
    <Item.Sections>
      <Item.Section>
        <Item.SectionTitle>Compaction</Item.SectionTitle>
        <Item.Group>
          <PreferenceSwitchItem
            preference={compactionEnabled}
            label="Compact long chats"
            description={withNote(
              "When a chat outgrows its model, earlier messages are replaced with a summary",
              sessionProviders &&
                `${sessionProviders} compact their own chats and use this only when a chat restarts`,
            )}
          />
          {isCompacting && (
            <>
              <PreferenceSelectItem
                preference={compactionThreshold}
                label="Compact when context is"
                description="Later keeps more word for word, but each reply costs more"
                options={CompactionThreshold.literals}
                getLabel={(threshold) => thresholdLabels[threshold]}
              />
              <PreferenceSelectItem
                preference={compactionRecent}
                label="Recent messages kept word for word"
                description="How much of the latest conversation is never compacted"
                options={RecentLength.literals}
                getLabel={(recent) => recentLabels[recent]}
              />
              <ModelItem />
            </>
          )}
        </Item.Group>
      </Item.Section>
      {isCompacting && (
        <>
          <Item.Section>
            <Item.SectionTitle>Summary instructions</Item.SectionTitle>
            <Item.Group>
              {ChatKind.literals.map((kind) => (
                <InstructionsItem key={kind} kind={kind} />
              ))}
            </Item.Group>
          </Item.Section>
          <Item.Section>
            <Item.SectionTitle>Recall</Item.SectionTitle>
            <Item.Group>
              <PreferenceSwitchItem
                preference={recallEnabled}
                label="Recall compacted messages"
                description={withNote(
                  "Before each reply, passages related to your latest message come back from what compaction summarized",
                  sessionProviders &&
                    `Not used with ${sessionProviders}, which keep their own context`,
                )}
              />
              {isRecalling && (
                <PreferenceSelectItem
                  preference={recallAmount}
                  label="How much to recall"
                  description="More brings back more detail, but each reply costs more"
                  options={RecallAmount.literals}
                  getLabel={(amount) => amountLabels[amount]}
                />
              )}
            </Item.Group>
          </Item.Section>
        </>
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

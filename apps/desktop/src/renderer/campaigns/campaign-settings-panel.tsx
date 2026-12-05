import RefreshIcon from "@hugeicons-pro/core-stroke-rounded/RefreshIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Reveal } from "@jaquelene/ui/reveal";
import { Switch } from "@jaquelene/ui/switch";
import type { ReactNode } from "react";
import { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";
import { RecallAmount } from "#bridge/recall.ts";
import { recentLabels, thresholdLabels } from "#renderer/compaction/compaction-settings.ts";
import { PreferenceSelect } from "#renderer/preferences/preference-select.tsx";
import { amountLabels } from "#renderer/recall/recall-settings.ts";
import type {
  CampaignSettings,
  CampaignSettingStore,
} from "#renderer/settings/campaign-settings.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  settings: CampaignSettings;
}

export function CampaignSettingsSummary({ settings }: Props) {
  const overrides = useStore(settings.overrides) ?? {};
  return Object.keys(overrides).length > 0 ? "Custom" : "Default";
}

function onOff(isOn: boolean) {
  return isOn ? "On" : "Off";
}

interface RowProps<Value> {
  store: CampaignSettingStore<Value>;
  label: string;
  format: (value: Value) => string;
  children: ReactNode;
}

function SettingRow<Value>({ store, label, format, children }: RowProps<Value>) {
  useStore(store);
  const isOverridden = store.isOverridden();

  return (
    <div className="flex min-h-12 items-center gap-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {isOverridden && <span className="size-1.5 shrink-0 rounded-full bg-accent" />}
          {label}
        </div>
        <div className="text-muted">
          {isOverridden ? `Default: ${format(store.inherited())}` : "Default"}
        </div>
      </div>
      {isOverridden && (
        <IconButton aria-label={`Use the default for ${label}`} onClick={store.reset}>
          <HugeiconsIcon icon={RefreshIcon} />
        </IconButton>
      )}
      {children}
    </div>
  );
}

function SwitchRow({ store, label }: { store: CampaignSettingStore<boolean>; label: string }) {
  const isOn = useStore(store);

  return (
    <SettingRow store={store} label={label} format={onOff}>
      <Switch aria-label={label} checked={isOn} onCheckedChange={store.set} />
    </SettingRow>
  );
}

interface SelectRowProps<Value extends string> {
  store: CampaignSettingStore<Value>;
  label: string;
  options: readonly Value[];
  labels: Record<Value, string>;
}

function SelectRow<Value extends string>({ store, label, options, labels }: SelectRowProps<Value>) {
  const getLabel = (option: Value) => labels[option];

  return (
    <SettingRow store={store} label={label} format={getLabel}>
      <PreferenceSelect preference={store} label={label} options={options} getLabel={getLabel} />
    </SettingRow>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="pt-2 text-muted">{title}</h3>
      {children}
    </section>
  );
}

export function CampaignSettingsDetails({ settings }: Props) {
  const isCompacting = useStore(settings.compactionEnabled);
  const isRecalling = useStore(settings.recallEnabled);

  return (
    <div>
      <Group title="Compaction">
        <SwitchRow store={settings.compactionEnabled} label="Compact long chats" />
        <Reveal open={isCompacting}>
          <SelectRow
            store={settings.compactionThreshold}
            label="Compact when context is"
            options={CompactionThreshold.literals}
            labels={thresholdLabels}
          />
          <SelectRow
            store={settings.recentLength}
            label="Recent messages kept"
            options={RecentLength.literals}
            labels={recentLabels}
          />
        </Reveal>
      </Group>
      <Reveal open={isCompacting}>
        <Group title="Recall">
          <SwitchRow store={settings.recallEnabled} label="Recall compacted messages" />
          <Reveal open={isRecalling}>
            <SelectRow
              store={settings.recallAmount}
              label="How much to recall"
              options={RecallAmount.literals}
              labels={amountLabels}
            />
          </Reveal>
        </Group>
      </Reveal>
      <Group title="Narrator">
        <SwitchRow store={settings.readsLinkedDocuments} label="Reads linked documents" />
      </Group>
      <Group title="Display">
        <SwitchRow store={settings.showThinking} label="Show thinking" />
      </Group>
    </div>
  );
}

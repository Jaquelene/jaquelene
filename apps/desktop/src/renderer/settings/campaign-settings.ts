import {
  globalLayer,
  resolve,
  type Resolved,
  scopeLayer,
  type Setting,
  type SettingValues,
} from "@jaquelene/settings";
import { toasts } from "@jaquelene/ui/toast";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { compactionSettings } from "#bridge/compaction.ts";
import { displaySettings } from "#bridge/display.ts";
import { recallSettings } from "#bridge/recall.ts";
import { campaignOverrides } from "#bridge/settings.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue, type LiveValue } from "#renderer/backend/live-value.ts";
import { savedSettings } from "#renderer/settings/setting-store.ts";
import type { Store } from "#renderer/store.ts";

export interface CampaignSettingStore<Value> extends Store<Value> {
  readonly isOverridden: () => boolean;
  readonly inherited: () => Value;
  readonly reset: () => void;
}

function report(change: Promise<unknown>) {
  void change.catch(() => toasts.add({ title: "Couldn’t change the setting" }));
}

function campaignSettingStore<Value>(
  chatId: string,
  overrides: LiveValue<SettingValues>,
  setting: Setting<Value>,
): CampaignSettingStore<Value> {
  let cached:
    | {
        overrides: SettingValues | undefined;
        saved: SettingValues | undefined;
        resolved: Resolved<Value, "campaign">;
      }
    | undefined;

  function current() {
    const campaign = overrides.get();
    const saved = savedSettings.get();
    if (!cached || cached.overrides !== campaign || cached.saved !== saved) {
      const layers = [scopeLayer(campaignOverrides, campaign ?? {}), globalLayer(saved ?? {})];
      cached = { overrides: campaign, saved, resolved: resolve(setting, layers) };
    }
    return cached.resolved;
  }

  return {
    get: () => current().value,
    isOverridden: () => current().source === "campaign",
    inherited: () => resolve(setting, [globalLayer(savedSettings.get() ?? {})]).value,
    subscribe(listener) {
      const stopOverrides = overrides.subscribe(listener);
      const stopSaved = savedSettings.subscribe(listener);
      return () => {
        stopOverrides();
        stopSaved();
      };
    },
    failure: overrides.failure,
    set: (value) =>
      report(
        callBackend((backend) =>
          backend.SetCampaignSetting({ chatId, key: setting.key, value: setting.encode(value) }),
        ),
      ),
    reset: () =>
      report(callBackend((backend) => backend.ClearCampaignSetting({ chatId, key: setting.key }))),
  };
}

export function createCampaignSettings(chatId: string) {
  const overrides = createLiveValue((backend) => backend.WatchCampaignSettings({ chatId }));
  const store = <Value>(setting: Setting<Value>) =>
    campaignSettingStore(chatId, overrides, setting);
  return {
    overrides,
    compactionEnabled: store(compactionSettings.enabled),
    compactionThreshold: store(compactionSettings.threshold),
    recentLength: store(compactionSettings.recent),
    recallEnabled: store(recallSettings.enabled),
    recallAmount: store(recallSettings.amount),
    readsLinkedDocuments: store(narratorReadsLinkedDocuments),
    showThinking: store(displaySettings.showThinking.campaign),
  };
}

export type CampaignSettings = ReturnType<typeof createCampaignSettings>;

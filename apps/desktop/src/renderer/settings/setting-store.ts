import { resolve, type Setting, type SettingValues } from "@jaquelene/settings";
import { toasts } from "@jaquelene/ui/toast";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Store } from "#renderer/store.ts";

const saved = createLiveValue((backend) => backend.WatchSettings());

export const loadSettings = saved.load;

function resolveSaved<Value>(setting: Setting<Value>, values: SettingValues | undefined) {
  return resolve(setting, values ? [{ source: "global", values }] : []).value;
}

export function settingStore<Value>(setting: Setting<Value>): Store<Value> {
  let resolved: { values: SettingValues | undefined; value: Value } | undefined;

  return {
    get() {
      const values = saved.get();
      if (!resolved || resolved.values !== values) {
        resolved = { values, value: resolveSaved(setting, values) };
      }
      return resolved.value;
    },
    subscribe: saved.subscribe,
    failure: saved.failure,
    set: (value) =>
      void callBackend((backend) =>
        backend.SetSetting({ key: setting.key, value: setting.encode(value) }),
      ).catch(() => toasts.add({ title: "Couldn’t change the setting" })),
  };
}

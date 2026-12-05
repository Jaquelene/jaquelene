import { globalLayer, resolve, type Setting, type SettingValues } from "@jaquelene/settings";
import { toasts } from "@jaquelene/ui/toast";
import type { Schema } from "effect";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Store } from "#renderer/store.ts";

const saved = createLiveValue((backend) => backend.WatchSettings());

export const loadSettings = saved.load;

function resolveSaved<Value>(setting: Setting<Value>, values: SettingValues | undefined) {
  return resolve(setting, values ? [globalLayer(values)] : []).value;
}

function isSaved(key: string, encoded: Schema.Json) {
  const values = saved.get();
  return values !== undefined && JSON.stringify(values[key]) === JSON.stringify(encoded);
}

export function settingStore<Value>(setting: Setting<Value>): Store<Value> {
  const listeners = new Set<() => void>();
  let resolved: { values: SettingValues | undefined; value: Value } | undefined;
  let unsaved: { encoded: Schema.Json; value: Value } | undefined;

  function notify() {
    for (const listener of listeners) listener();
  }

  return {
    get() {
      if (unsaved && isSaved(setting.key, unsaved.encoded)) unsaved = undefined;
      if (unsaved) return unsaved.value;
      const values = saved.get();
      if (!resolved || resolved.values !== values) {
        resolved = { values, value: resolveSaved(setting, values) };
      }
      return resolved.value;
    },
    subscribe(listener) {
      listeners.add(listener);
      const stop = saved.subscribe(listener);
      return () => {
        listeners.delete(listener);
        stop();
      };
    },
    failure: saved.failure,
    set(value) {
      const change = { encoded: setting.encode(value), value };
      unsaved = change;
      notify();
      void callBackend((backend) =>
        backend.SetSetting({ key: setting.key, value: change.encoded }),
      ).catch(() => {
        if (unsaved === change) unsaved = undefined;
        notify();
        toasts.add({ title: "Couldn’t change the setting" });
      });
    },
  };
}

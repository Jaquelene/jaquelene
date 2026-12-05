import type { SettingValues } from "@jaquelene/settings";
import { toasts } from "@jaquelene/ui/toast";
import type { Schema } from "effect";
import type { LiveValue } from "#renderer/backend/live-value.ts";

type Change = { readonly value: Schema.Json } | null;

interface Writes {
  readonly write: (key: string, value: Schema.Json) => Promise<unknown>;
  readonly clear?: (key: string) => Promise<unknown>;
}

export interface SettingsSource {
  readonly values: () => SettingValues | undefined;
  readonly subscribe: (listener: () => void) => () => void;
  readonly load: () => Promise<unknown>;
  readonly write: (key: string, value: Schema.Json) => void;
}

export interface ClearableSettingsSource extends SettingsSource {
  readonly clear: (key: string) => void;
}

export function isSameJson(a: Schema.Json | undefined, b: Schema.Json | undefined) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function isSettled(saved: SettingValues | undefined, key: string, change: Change) {
  if (!saved) return false;
  if (change === null) return !Object.hasOwn(saved, key);
  return Object.hasOwn(saved, key) && isSameJson(saved[key], change.value);
}

function withChanges(saved: SettingValues, changes: ReadonlyMap<string, Change>): SettingValues {
  const values: Record<string, Schema.Json> = { ...saved };
  for (const [key, change] of changes) {
    if (change === null) delete values[key];
    else values[key] = change.value;
  }
  return values;
}

export function createSettingsSource(
  saved: LiveValue<SettingValues>,
  writes: Required<Writes>,
): ClearableSettingsSource;
export function createSettingsSource(
  saved: LiveValue<SettingValues>,
  writes: Pick<Writes, "write">,
): SettingsSource;
export function createSettingsSource(
  saved: LiveValue<SettingValues>,
  writes: Writes,
): ClearableSettingsSource {
  const listeners = new Set<() => void>();
  const unsaved = new Map<string, Change>();
  let version = 0;
  let shown:
    | { saved: SettingValues | undefined; version: number; values: SettingValues | undefined }
    | undefined;

  function notify() {
    version++;
    for (const listener of listeners) listener();
  }

  function change(key: string, next: Change, save: Promise<unknown>) {
    unsaved.set(key, next);
    notify();
    save.catch(() => {
      if (unsaved.get(key) === next) unsaved.delete(key);
      notify();
      toasts.add({ title: "Couldn’t change the setting" });
    });
  }

  return {
    values() {
      const current = saved.get();
      for (const [key, next] of unsaved) {
        if (!isSettled(current, key, next)) continue;
        unsaved.delete(key);
        version++;
      }
      if (!shown || shown.saved !== current || shown.version !== version) {
        const values = unsaved.size === 0 || !current ? current : withChanges(current, unsaved);
        shown = { saved: current, version, values };
      }
      return shown.values;
    },
    subscribe(listener) {
      listeners.add(listener);
      const stop = saved.subscribe(listener);
      return () => {
        listeners.delete(listener);
        stop();
      };
    },
    load: saved.load,
    write: (key, value) => change(key, { value }, writes.write(key, value)),
    clear(key) {
      if (writes.clear) change(key, null, writes.clear(key));
    },
  };
}

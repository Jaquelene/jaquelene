import { useSyncExternalStore } from "react";

interface Preference<Value> {
  get: () => Value;
  set: (value: Value) => void;
  subscribe: (listener: () => void) => () => void;
}

function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function isSameType<Value>(value: unknown, reference: Value): value is Value {
  return typeof value === typeof reference;
}

export function createPreference<Value extends boolean | number | string>(
  key: string,
  defaultValue: Value,
): Preference<Value> {
  const listeners = new Set<() => void>();
  const stored = readStored(key);
  let current = isSameType(stored, defaultValue) ? stored : defaultValue;

  return {
    get: () => current,
    set(value) {
      current = value;
      localStorage.setItem(key, JSON.stringify(value));
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function usePreference<Value>(preference: Preference<Value>) {
  const value = useSyncExternalStore(preference.subscribe, preference.get);
  return [value, preference.set] as const;
}

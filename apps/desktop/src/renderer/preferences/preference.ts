import { createStore, type Store, useStore } from "#renderer/store.ts";

function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function createPreference<Value extends boolean | number | string>(
  key: string,
  defaultValue: Value,
  isValid = (value: unknown): value is Value => typeof value === typeof defaultValue,
): Store<Value> {
  const stored = readStored(key);
  const store = createStore(isValid(stored) ? stored : defaultValue);

  return {
    ...store,
    set(value) {
      localStorage.setItem(key, JSON.stringify(value));
      store.set(value);
    },
  };
}

export function usePreference<Value>(preference: Store<Value>) {
  return [useStore(preference), preference.set] as const;
}

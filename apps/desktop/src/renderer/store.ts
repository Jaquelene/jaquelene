import { useSyncExternalStore } from "react";

export interface ReadableStore<Value> {
  get: () => Value;
  subscribe: (listener: () => void) => () => void;
}

export interface Store<Value> extends ReadableStore<Value> {
  set: (value: Value) => void;
}

export function createStore<Value>(initialValue: Value): Store<Value> {
  const listeners = new Set<() => void>();
  let current = initialValue;

  return {
    get: () => current,
    set(value) {
      current = value;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useStore<Value>(store: ReadableStore<Value>) {
  return useSyncExternalStore(store.subscribe, store.get);
}

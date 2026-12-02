import { useEffect, useState, useSyncExternalStore } from "react";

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

export function useSettledStore<Value>(store: ReadableStore<Value>, delayMs: number) {
  const [settled, setSettled] = useState(() => ({ store, value: store.get() }));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => setSettled({ store, value: store.get() }), delayMs);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [store, delayMs]);

  return settled.store === store ? settled.value : store.get();
}

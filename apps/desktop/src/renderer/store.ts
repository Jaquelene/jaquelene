import { useCallback, useSyncExternalStore } from "react";

export class StoreFailure extends Error {
  readonly retry: () => void;

  constructor(retry: () => void) {
    super("The store stopped updating");
    this.retry = retry;
  }
}

export interface ReadableStore<Value> {
  get: () => Value;
  subscribe: (listener: () => void) => () => void;
  failure?: () => StoreFailure | undefined;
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

const neverFails = () => () => {};
const noFailure = () => undefined;

function useFailure(store: ReadableStore<unknown>) {
  const failure = useSyncExternalStore(
    store.failure ? store.subscribe : neverFails,
    store.failure ?? noFailure,
  );
  if (failure) throw failure;
}

export function useStore<Value>(store: ReadableStore<Value>) {
  useFailure(store);
  return useSyncExternalStore(store.subscribe, store.get);
}

export function useStoreSelection<Value, Selected>(
  store: ReadableStore<Value>,
  select: (value: Value) => Selected,
) {
  useFailure(store);
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}

export function useSettledStore<Value>(store: ReadableStore<Value>, delayMs: number) {
  useFailure(store);
  const subscribe = useCallback(
    (listener: () => void) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const unsubscribe = store.subscribe(() => {
        clearTimeout(timer);
        timer = setTimeout(listener, delayMs);
      });
      return () => {
        clearTimeout(timer);
        unsubscribe();
      };
    },
    [store, delayMs],
  );
  return useSyncExternalStore(subscribe, store.get);
}

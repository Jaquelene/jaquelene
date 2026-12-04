import type { Stream } from "effect";
import { type BackendClient, watchBackend } from "#renderer/backend/client.ts";
import { createStore, type ReadableStore, StoreFailure } from "#renderer/store.ts";

export const loadHoldMs = 30_000;

export interface LiveValue<Value> extends ReadableStore<Value | undefined> {
  failure: () => StoreFailure | undefined;
  load: () => Promise<Value>;
}

interface Waiter<Value> {
  resolve: (value: Value) => void;
  reject: (failure: StoreFailure) => void;
}

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
  onActiveChange?: (isActive: boolean) => void,
): LiveValue<Value> {
  const store = createStore<Value | undefined>(undefined);
  const failure = createStore<StoreFailure | undefined>(undefined);
  let waiters: Waiter<Value>[] = [];
  let subscribers = 0;
  let current: { value: Value } | undefined;
  let stop: () => void;

  function settle(settleWaiter: (waiter: Waiter<Value>) => void) {
    const settled = waiters;
    waiters = [];
    for (const waiter of settled) settleWaiter(waiter);
  }

  function start() {
    stop = watchBackend(
      watch,
      (value) => {
        current = { value };
        store.set(value);
        settle(({ resolve }) => resolve(value));
      },
      () => {
        current = undefined;
        const failed = new StoreFailure(retry);
        failure.set(failed);
        settle(({ reject }) => reject(failed));
      },
    );
  }

  function retry() {
    if (!failure.get()) return;
    failure.set(undefined);
    if (subscribers > 0) start();
  }

  function subscribe(listener: () => void) {
    const unsubscribeValue = store.subscribe(listener);
    const unsubscribeFailure = failure.subscribe(listener);
    if (subscribers++ === 0) {
      start();
      onActiveChange?.(true);
    }
    return () => {
      unsubscribeValue();
      unsubscribeFailure();
      if (--subscribers > 0) return;
      current = undefined;
      stop();
      failure.set(undefined);
      onActiveChange?.(false);
    };
  }

  return {
    get: store.get,
    failure: failure.get,
    subscribe,
    async load() {
      const release = subscribe(() => {});
      retry();
      try {
        if (current) return current.value;
        return await new Promise<Value>((resolve, reject) => waiters.push({ resolve, reject }));
      } finally {
        setTimeout(release, loadHoldMs);
      }
    },
  };
}

export function createLiveValues<Input, Value, Failure>(
  keyOf: (input: Input) => string,
  watch: (backend: BackendClient, input: Input) => Stream.Stream<Value, Failure>,
) {
  const values = new Map<string, LiveValue<Value>>();

  function get(input: Input) {
    const key = keyOf(input);
    const existing = values.get(key);
    if (existing) return existing;
    const value = createLiveValue(
      (backend) => watch(backend, input),
      (isActive) => {
        if (isActive && !values.has(key)) values.set(key, value);
        if (!isActive && values.get(key) === value) values.delete(key);
      },
    );
    values.set(key, value);
    return value;
  }

  function forget(inputs: readonly Input[]) {
    for (const input of inputs) values.delete(keyOf(input));
  }

  return Object.assign(get, { forget });
}

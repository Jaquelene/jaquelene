import type { Stream } from "effect";
import { type BackendClient, readBackend, watchBackend } from "#renderer/backend/client.ts";
import { createStore, type ReadableStore, StoreFailure } from "#renderer/store.ts";

export interface LiveValue<Value> extends ReadableStore<Value | undefined> {
  failure: () => StoreFailure | undefined;
  load: () => Promise<void>;
}

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
): LiveValue<Value> {
  const store = createStore<Value | undefined>(undefined);
  const failure = createStore<StoreFailure | undefined>(undefined);
  let subscribers = 0;
  let isCurrent = false;
  let stop = () => {};

  function start() {
    stop = watchBackend(
      watch,
      (value) => {
        isCurrent = true;
        store.set(value);
      },
      () => {
        isCurrent = false;
        failure.set(new StoreFailure(retry));
      },
    );
  }

  function retry() {
    if (!failure.get()) return;
    failure.set(undefined);
    if (subscribers === 0) return;
    stop();
    start();
  }

  function subscribe(listener: () => void) {
    const unsubscribeValue = store.subscribe(listener);
    const unsubscribeFailure = failure.subscribe(listener);
    if (subscribers++ === 0) start();
    return () => {
      unsubscribeValue();
      unsubscribeFailure();
      if (--subscribers > 0) return;
      isCurrent = false;
      stop();
      failure.set(undefined);
    };
  }

  return {
    get: store.get,
    failure: failure.get,
    subscribe,
    async load() {
      if (isCurrent) return;
      const value = await readBackend(watch);
      if (!isCurrent) store.set(value);
    },
  };
}

export async function loadLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
) {
  const value = createLiveValue(watch);
  await value.load();
  return value;
}

export function createLiveValues<Input, Value, Failure>(
  keyOf: (input: Input) => string,
  watch: (backend: BackendClient, input: Input) => Stream.Stream<Value, Failure>,
) {
  const values = new Map<string, LiveValue<Value>>();
  return (input: Input) => {
    const key = keyOf(input);
    const existing = values.get(key);
    if (existing) return existing;
    const value = createLiveValue((backend) => watch(backend, input));
    values.set(key, value);
    return value;
  };
}

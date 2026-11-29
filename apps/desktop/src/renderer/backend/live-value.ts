import type { Stream } from "effect";
import { type BackendClient, watchBackend } from "#renderer/backend/client.ts";
import { createStore, type ReadableStore } from "#renderer/store.ts";

interface LiveValue<Value> extends ReadableStore<Value | undefined> {
  load: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
): LiveValue<Value> {
  const store = createStore<Value | undefined>(undefined);
  let subscribers = 0;
  let stop: () => void;

  function subscribe(listener: () => void) {
    const unsubscribe = store.subscribe(listener);
    if (subscribers++ === 0) stop = watchBackend(watch, store.set);
    return () => {
      unsubscribe();
      if (--subscribers === 0) stop();
    };
  }

  async function refresh() {
    if (subscribers > 0 && store.get() !== undefined) return;
    await new Promise<void>((resolve) => {
      const unsubscribe = subscribe(() => {
        unsubscribe();
        resolve();
      });
    });
  }

  return {
    get: store.get,
    subscribe,
    refresh,
    async load() {
      if (store.get() === undefined) await refresh();
    },
  };
}

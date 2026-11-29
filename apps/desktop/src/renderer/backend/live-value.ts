import type { Stream } from "effect";
import { type BackendClient, watchBackend } from "#renderer/backend/client.ts";
import { createStore, type ReadableStore } from "#renderer/store.ts";

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
): ReadableStore<Value | undefined> {
  const store = createStore<Value | undefined>(undefined);
  let subscribers = 0;
  let stop: () => void;

  return {
    get: store.get,
    subscribe(listener) {
      const unsubscribe = store.subscribe(listener);
      if (subscribers++ === 0) stop = watchBackend(watch, store.set);
      return () => {
        unsubscribe();
        if (--subscribers === 0) stop();
      };
    },
  };
}

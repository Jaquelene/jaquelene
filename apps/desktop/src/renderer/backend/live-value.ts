import { Effect, Stream } from "effect";
import { type BackendClient, callBackend, watchBackend } from "#renderer/backend/client.ts";
import { createStore, type ReadableStore } from "#renderer/store.ts";

export interface LiveValue<Value> extends ReadableStore<Value | undefined> {
  load: () => Promise<void>;
}

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
): LiveValue<Value> {
  const store = createStore<Value | undefined>(undefined);
  let subscribers = 0;
  let isCurrent = false;
  let stop: () => void;

  function subscribe(listener: () => void) {
    const unsubscribe = store.subscribe(listener);
    if (subscribers++ === 0) {
      stop = watchBackend(watch, (value) => {
        isCurrent = true;
        store.set(value);
      });
    }
    return () => {
      unsubscribe();
      if (--subscribers > 0) return;
      isCurrent = false;
      stop();
    };
  }

  return {
    get: store.get,
    subscribe,
    async load() {
      if (isCurrent) return;
      const value = await callBackend((backend) =>
        Stream.runHead(watch(backend)).pipe(Effect.flatMap((head) => Effect.fromOption(head))),
      );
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

import type { Stream } from "effect";
import { useSyncExternalStore } from "react";
import { type BackendClient, watchBackend } from "#renderer/backend/client.ts";

interface LiveValue<Value> {
  get: () => Value | undefined;
  subscribe: (listener: () => void) => () => void;
}

export function createLiveValue<Value, Failure>(
  watch: (backend: BackendClient) => Stream.Stream<Value, Failure>,
): LiveValue<Value> {
  const listeners = new Set<() => void>();
  let current: Value | undefined;
  let stop: (() => void) | undefined;

  return {
    get: () => current,
    subscribe(listener) {
      listeners.add(listener);
      stop ??= watchBackend(watch, (value) => {
        current = value;
        for (const notify of listeners) notify();
      });
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        stop?.();
        stop = undefined;
      };
    },
  };
}

export function useLiveValue<Value>(liveValue: LiveValue<Value>) {
  return useSyncExternalStore(liveValue.subscribe, liveValue.get);
}

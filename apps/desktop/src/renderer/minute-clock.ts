import { Duration } from "effect";
import type { ReadableStore } from "#renderer/store.ts";

const minute = Duration.toMillis("1 minute");
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  for (const listener of listeners) listener();
}

export const minuteClock: ReadableStore<number> = {
  get: () => Math.floor(Date.now() / minute) * minute,
  subscribe(listener) {
    listeners.add(listener);
    timer ??= setInterval(tick, minute);
    return () => {
      listeners.delete(listener);
      if (listeners.size > 0) return;
      clearInterval(timer);
      timer = undefined;
    };
  },
};

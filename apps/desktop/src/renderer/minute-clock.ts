import { Duration } from "effect";
import type { ReadableStore } from "#renderer/store.ts";

const minute = Duration.toMillis("1 minute");
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function startOfMinute(time: number) {
  return time - (time % minute);
}

function scheduleTick() {
  const now = Date.now();
  timer = setTimeout(
    () => {
      for (const listener of listeners) listener();
      scheduleTick();
    },
    startOfMinute(now) + minute - now,
  );
}

export const minuteClock: ReadableStore<number> = {
  get: () => startOfMinute(Date.now()),
  subscribe(listener) {
    listeners.add(listener);
    if (listeners.size === 1) scheduleTick();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) clearTimeout(timer);
    };
  },
};

import type { EventEmitter } from "node:events";
import { Effect } from "effect";

export function listen<Args extends unknown[]>(
  emitter: Pick<EventEmitter, "on" | "off">,
  event: string,
  listener: (...args: Args) => void,
) {
  return Effect.acquireRelease(
    Effect.sync(() => emitter.on(event, listener)),
    () => Effect.sync(() => emitter.off(event, listener)),
  );
}

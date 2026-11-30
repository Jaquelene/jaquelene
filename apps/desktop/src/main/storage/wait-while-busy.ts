import { Effect, Schedule } from "effect";
import { isSqlError } from "effect/sql/SqlError";

const retryInterval = "50 millis";
const maxWait = "5 seconds";

export function waitWhileBusy<A, E, R>(effect: Effect.Effect<A, E, R>) {
  return effect.pipe(
    Effect.retry({
      while: (error) => isSqlError(error) && error.reason._tag === "LockTimeoutError",
      schedule: Schedule.spaced(retryInterval).pipe(Schedule.upTo({ duration: maxWait })),
    }),
    Effect.uninterruptible,
  );
}

import { Effect, Schedule } from "effect";
import { isSqlError } from "effect/sql/SqlError";

const retrySchedule = Schedule.spaced("50 millis").pipe(Schedule.upTo({ duration: "5 seconds" }));

export function waitWhileBusy<A, E, R>(effect: Effect.Effect<A, E, R>) {
  return effect.pipe(
    Effect.retry({
      while: (error) => isSqlError(error) && error.reason._tag === "LockTimeoutError",
      schedule: retrySchedule,
    }),
    Effect.uninterruptible,
  );
}

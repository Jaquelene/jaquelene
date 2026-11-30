import { Context, Effect, FiberHandle, Layer, Schedule } from "effect";
import { SqlClient } from "effect/sql";
import { logFailure } from "#main/log.ts";

const retryInterval = "1 second";

export class WriteAheadLog extends Context.Service<
  WriteAheadLog,
  { readonly empty: Effect.Effect<void> }
>()("@jaquelene/desktop/WriteAheadLog") {
  static readonly layer = Layer.effect(WriteAheadLog)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const retrying = yield* FiberHandle.make();

      const tryEmpty = sql<{ busy: number }>`PRAGMA wal_checkpoint(TRUNCATE)`.pipe(
        Effect.flatMap(([{ busy }]) => (busy ? Effect.fail("The database is busy") : Effect.void)),
      );

      const keepTrying = FiberHandle.run(
        retrying,
        Effect.retry(tryEmpty, Schedule.spaced(retryInterval)),
        { onlyIfMissing: true },
      );

      const empty = tryEmpty.pipe(
        Effect.catch((error) =>
          Effect.andThen(
            logFailure("Couldn't empty the write-ahead log, so it will be retried", error),
            keepTrying,
          ),
        ),
        Effect.asVoid,
      );

      yield* empty;
      return WriteAheadLog.of({ empty });
    }),
  );
}

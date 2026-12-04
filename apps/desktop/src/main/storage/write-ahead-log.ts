import { Context, Effect, FiberHandle, Layer, Schedule, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { logFailure } from "#main/log.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";

const retryInterval = "1 second";

export class WriteAheadLog extends Context.Service<
  WriteAheadLog,
  { readonly truncate: Effect.Effect<void> }
>()("@jaquelene/desktop/WriteAheadLog") {
  static readonly layer = Layer.effect(WriteAheadLog)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const retrying = yield* FiberHandle.make();

      const tryTruncate = sql`PRAGMA wal_checkpoint(TRUNCATE)`.pipe(
        decodeRows(Schema.Struct({ busy: Schema.Number })),
        Effect.flatMap(([{ busy }]) => (busy ? Effect.fail("The database is busy") : Effect.void)),
      );

      const keepTrying = FiberHandle.run(
        retrying,
        Effect.retry(tryTruncate, Schedule.spaced(retryInterval)),
        { onlyIfMissing: true },
      );

      const truncate = tryTruncate.pipe(
        Effect.catch((error) =>
          Effect.andThen(
            logFailure("Couldn't truncate the write-ahead log, so it will be retried", error),
            keepTrying,
          ),
        ),
        Effect.asVoid,
      );

      yield* truncate;
      return WriteAheadLog.of({ truncate });
    }),
  );
}

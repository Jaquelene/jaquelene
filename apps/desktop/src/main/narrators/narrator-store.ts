import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import { Narrator } from "#bridge/narrators.ts";
import { runQuery } from "#main/storage/run-query.ts";

export class NarratorStore extends Context.Service<
  NarratorStore,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Narrator>>;
    readonly save: (narrator: Narrator) => Effect.Effect<void>;
    readonly delete: (id: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/NarratorStore") {
  static readonly layer = Layer.effect(NarratorStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const changeCount = yield* SubscriptionRef.make(0);

      const findNarrators = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Narrator,
        execute: () =>
          sql`SELECT id, name, instructions FROM narrators ORDER BY name COLLATE NOCASE`,
      });

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      return NarratorStore.of({
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => runQuery(findNarrators(undefined))),
          Stream.changes,
        ),
        save: (narrator) =>
          write(sql`
            INSERT INTO narrators ${sql.insert(narrator)}
            ON CONFLICT (id) DO UPDATE SET name = excluded.name, instructions = excluded.instructions
          `),
        delete: (id) => write(sql`DELETE FROM narrators WHERE id = ${id}`),
      });
    }),
  );
}

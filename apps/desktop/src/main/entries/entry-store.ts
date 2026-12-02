import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import { findLinkedEntryIds, Entry, entryUrlPrefix, EntrySummary } from "#bridge/entries.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

export class EntryStore extends Context.Service<
  EntryStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<EntrySummary>>;
    readonly changes: Stream.Stream<ReadonlyArray<EntrySummary>>;
    readonly get: (id: string) => Effect.Effect<Entry | null>;
    readonly followLinks: (startIds: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<Entry>>;
    readonly create: (entry: Entry) => Effect.Effect<void>;
    readonly save: (entry: Entry) => Effect.Effect<void>;
    readonly countLinkingEntries: (entryIds: ReadonlyArray<string>) => Effect.Effect<number>;
    readonly delete: (entryIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/EntryStore") {
  static readonly layer = Layer.effect(EntryStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;
      const changeCount = yield* SubscriptionRef.make(0);

      const findSummaries = SqlSchema.findAll({
        Request: Schema.Void,
        Result: EntrySummary,
        execute: () => sql`SELECT id, name FROM entries ORDER BY updated_at DESC`,
      });

      const findEntries = SqlSchema.findAll({
        Request: Schema.String,
        Result: Entry,
        execute: (id) => sql`SELECT id, name, text FROM entries WHERE id = ${id}`,
      });

      const countLinks = SqlSchema.findAll({
        Request: Schema.fromJsonString(Schema.Array(Schema.String)),
        Result: Schema.Struct({ count: Schema.Number }),
        execute: (entryIds) => sql`
          WITH targets AS (SELECT value AS id FROM json_each(${entryIds}))
          SELECT COUNT(*) AS count
          FROM entries
          WHERE id NOT IN (SELECT id FROM targets) AND EXISTS (
            SELECT 1 FROM targets
            WHERE instr(entries.text, '](' || ${entryUrlPrefix} || targets.id || ')') > 0
          )
        `,
      });

      const list = runQuery(findSummaries(undefined));

      const get = (id: string) =>
        findEntries(id).pipe(
          Effect.map(([entry]) => entry ?? null),
          runQuery,
        );

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      return EntryStore.of({
        list,
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        get,
        followLinks: Effect.fnUntraced(function* (startIds) {
          const ids = new Set(startIds);
          const followed: Entry[] = [];
          for (const id of ids) {
            const entry = yield* get(id);
            if (!entry) continue;
            followed.push(entry);
            for (const linkedId of findLinkedEntryIds(entry.text)) ids.add(linkedId);
          }
          return followed;
        }),
        create: ({ id, name, text }) =>
          write(sql`INSERT INTO entries ${sql.insert({ id, name, text, updatedAt: Date.now() })}`),
        save: ({ id, name, text }) =>
          write(sql`
            UPDATE entries SET name = ${name}, text = ${text}, updated_at = ${Date.now()}
            WHERE id = ${id}
          `),
        countLinkingEntries: (entryIds) =>
          countLinks(entryIds).pipe(
            Effect.map(([{ count }]) => count),
            runQuery,
          ),
        delete: (entryIds) =>
          write(
            sql`DELETE FROM entries WHERE ${sql.in("id", entryIds)}`.pipe(
              Effect.andThen(writeAheadLog.truncate),
            ),
          ),
      });
    }),
  );
}

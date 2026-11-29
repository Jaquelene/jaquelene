import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import { Note, NoteSummary } from "#bridge/notes.ts";
import { emptyWriteAheadLog } from "#main/storage/database.ts";
import { dieWithoutContent } from "#main/storage/die-without-content.ts";

export class NoteStore extends Context.Service<
  NoteStore,
  {
    readonly changes: Stream.Stream<ReadonlyArray<NoteSummary>>;
    readonly get: (id: string) => Effect.Effect<Note | null>;
    readonly create: Effect.Effect<string>;
    readonly save: (note: Note) => Effect.Effect<void>;
    readonly delete: (noteIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/NoteStore") {
  static readonly layer = Layer.effect(NoteStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const changeCount = yield* SubscriptionRef.make(0);

      const findSummaries = SqlSchema.findAll({
        Request: Schema.Void,
        Result: NoteSummary,
        execute: () => sql`SELECT id, name FROM notes ORDER BY updated_at DESC`,
      });

      const findNotes = SqlSchema.findAll({
        Request: Schema.String,
        Result: Note,
        execute: (id) => sql`SELECT id, name, text FROM notes WHERE id = ${id}`,
      });

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          dieWithoutContent,
        );

      return NoteStore.of({
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => dieWithoutContent(findSummaries(undefined))),
          Stream.changes,
        ),
        get: (id) =>
          findNotes(id).pipe(
            Effect.map(([note]) => note ?? null),
            dieWithoutContent,
          ),
        create: Effect.suspend(() => {
          const note = { id: randomUUID(), name: "", text: "", updatedAt: Date.now() };
          return Effect.as(write(sql`INSERT INTO notes ${sql.insert(note)}`), note.id);
        }),
        save: ({ id, name, text }) =>
          write(sql`
            UPDATE notes SET name = ${name}, text = ${text}, updated_at = ${Date.now()}
            WHERE id = ${id}
          `),
        delete: (noteIds) =>
          write(
            sql`DELETE FROM notes WHERE ${sql.in("id", noteIds)}`.pipe(
              Effect.andThen(emptyWriteAheadLog(sql)),
            ),
          ),
      });
    }),
  );
}

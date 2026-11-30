import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, SqlSchema } from "effect/sql";
import { findLinkedNoteIds, Note, NoteExcerpt, noteUrlPrefix, NoteSummary } from "#bridge/notes.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

const excerptLength = 200;

export class NoteStore extends Context.Service<
  NoteStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<NoteSummary>>;
    readonly changes: Stream.Stream<ReadonlyArray<NoteSummary>>;
    readonly excerpts: Effect.Effect<ReadonlyArray<NoteExcerpt>>;
    readonly get: (id: string) => Effect.Effect<Note | null>;
    readonly followLinks: (startIds: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<Note>>;
    readonly create: (note: NoteSummary) => Effect.Effect<void>;
    readonly save: (note: Note) => Effect.Effect<void>;
    readonly countLinkingNotes: (noteIds: ReadonlyArray<string>) => Effect.Effect<number>;
    readonly delete: (noteIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/NoteStore") {
  static readonly layer = Layer.effect(NoteStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;
      const changeCount = yield* SubscriptionRef.make(0);

      const findSummaries = SqlSchema.findAll({
        Request: Schema.Void,
        Result: NoteSummary,
        execute: () => sql`SELECT id, name FROM notes ORDER BY updated_at DESC`,
      });

      const findExcerpts = SqlSchema.findAll({
        Request: Schema.Void,
        Result: NoteExcerpt,
        execute: () => sql`SELECT id, substr(text, 1, ${excerptLength}) AS excerpt FROM notes`,
      });

      const findNotes = SqlSchema.findAll({
        Request: Schema.String,
        Result: Note,
        execute: (id) => sql`SELECT id, name, text FROM notes WHERE id = ${id}`,
      });

      const countLinks = SqlSchema.findAll({
        Request: Schema.fromJsonString(Schema.Array(Schema.String)),
        Result: Schema.Struct({ count: Schema.Number }),
        execute: (noteIds) => sql`
          WITH targets AS (SELECT value AS id FROM json_each(${noteIds}))
          SELECT COUNT(*) AS count
          FROM notes
          WHERE id NOT IN (SELECT id FROM targets) AND EXISTS (
            SELECT 1 FROM targets
            WHERE instr(notes.text, '](' || ${noteUrlPrefix} || targets.id || ')') > 0
          )
        `,
      });

      const list = runQuery(findSummaries(undefined));

      const get = (id: string) =>
        findNotes(id).pipe(
          Effect.map(([note]) => note ?? null),
          runQuery,
        );

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      return NoteStore.of({
        list,
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        excerpts: runQuery(findExcerpts(undefined)),
        get,
        followLinks: Effect.fnUntraced(function* (startIds) {
          const ids = new Set(startIds);
          const followed: Note[] = [];
          for (const id of ids) {
            const note = yield* get(id);
            if (!note) continue;
            followed.push(note);
            for (const linkedId of findLinkedNoteIds(note.text)) ids.add(linkedId);
          }
          return followed;
        }),
        create: ({ id, name }) =>
          write(
            sql`INSERT INTO notes ${sql.insert({ id, name, text: "", updatedAt: Date.now() })}`,
          ),
        save: ({ id, name, text }) =>
          write(sql`
            UPDATE notes SET name = ${name}, text = ${text}, updated_at = ${Date.now()}
            WHERE id = ${id}
          `),
        countLinkingNotes: (noteIds) =>
          countLinks(noteIds).pipe(
            Effect.map(([{ count }]) => count),
            runQuery,
          ),
        delete: (noteIds) =>
          write(
            sql`DELETE FROM notes WHERE ${sql.in("id", noteIds)}`.pipe(
              Effect.andThen(writeAheadLog.truncate),
            ),
          ),
      });
    }),
  );
}

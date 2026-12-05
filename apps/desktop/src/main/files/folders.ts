import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { Folder } from "#bridge/folders.ts";
import { Files } from "#main/files/files.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const decodeIds = decodeRows(Schema.Struct({ id: Schema.String }));

export class Folders extends Context.Service<
  Folders,
  {
    readonly list: Effect.Effect<ReadonlyArray<Folder>>;
    readonly changes: Stream.Stream<ReadonlyArray<Folder>>;
    readonly named: (name: string, parentId: string | null) => Effect.Effect<string | null>;
    readonly create: (name: string, parentId: string | null) => Effect.Effect<string>;
    readonly ensure: (name: string, parentId: string | null) => Effect.Effect<string>;
    readonly rename: (id: string, name: string) => Effect.Effect<void>;
    readonly move: (ids: ReadonlyArray<string>, parentId: string | null) => Effect.Effect<void>;
    readonly delete: (ids: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly deleteIfEmpty: (id: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Folders") {
  static readonly layer = Layer.effect(Folders)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const files = yield* Files;
      const searchIndex = yield* SearchIndex;
      const changeCount = yield* SubscriptionRef.make(0);

      const write = (statement: Effect.Effect<unknown, SqlError.SqlError>) =>
        statement.pipe(
          sql.withTransaction,
          Effect.andThen(SubscriptionRef.update(changeCount, (count) => count + 1)),
          runQuery,
        );

      const list = sql`
        SELECT id, parent_id, name, created_at FROM folders ORDER BY name
      `.pipe(decodeRows(Folder), runQuery);

      const subtreeOf = (ids: ReadonlyArray<string>) =>
        sql`
          WITH RECURSIVE subtree (id) AS (
            SELECT value FROM json_each(${JSON.stringify(ids)})
            UNION SELECT folders.id FROM folders JOIN subtree ON folders.parent_id = subtree.id
          )
          SELECT id FROM subtree
        `.pipe(
          decodeIds,
          Effect.map((rows) => rows.map(({ id }) => id)),
        );

      const index = (id: string, name: string) =>
        searchIndex.index({ kind: "folder", id, title: name, body: "" });

      const create = (name: string, parentId: string | null) => {
        const id = randomUUID();
        return Effect.as(
          write(
            Effect.andThen(
              sql`INSERT INTO folders ${sql.insert({ id, parentId, name, createdAt: Date.now() })}`,
              index(id, name),
            ),
          ),
          id,
        );
      };

      const findNamed = (name: string, parentId: string | null) =>
        sql`SELECT id FROM folders WHERE name = ${name} AND parent_id IS ${parentId}`.pipe(
          decodeIds,
          Effect.map(([folder]) => folder?.id ?? null),
          runQuery,
        );

      const remove = Effect.fnUntraced(function* (ids: ReadonlyArray<string>) {
        if (ids.length === 0) return;
        const subtree = yield* runQuery(subtreeOf(ids));
        const contained = yield* sql`
          SELECT id FROM files WHERE ${sql.in("folder_id", subtree)}
        `.pipe(decodeIds, runQuery);
        yield* files.delete(contained.map(({ id }) => id));
        yield* write(
          Effect.andThen(
            sql`DELETE FROM folders WHERE ${sql.in("id", ids)}`,
            searchIndex.remove(subtree),
          ),
        );
      });

      return Folders.of({
        list,
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => list),
          Stream.changes,
        ),
        named: findNamed,
        create,
        ensure: (name, parentId) =>
          Effect.flatMap(findNamed(name, parentId), (id) =>
            id === null ? create(name, parentId) : Effect.succeed(id),
          ),
        rename: (id, name) =>
          write(
            Effect.andThen(
              sql`UPDATE folders SET name = ${name} WHERE id = ${id}`,
              searchIndex.retitle(id, name),
            ),
          ),
        move: Effect.fnUntraced(function* (ids, parentId) {
          if (ids.length === 0) return;
          const subtree = new Set(yield* runQuery(subtreeOf(ids)));
          if (parentId !== null && subtree.has(parentId)) return;
          yield* write(sql`UPDATE folders SET parent_id = ${parentId} WHERE ${sql.in("id", ids)}`);
        }),
        delete: remove,
        deleteIfEmpty: (id) =>
          write(
            sql`
              DELETE FROM folders WHERE id = ${id}
                AND NOT EXISTS (SELECT 1 FROM files WHERE folder_id = ${id})
                AND NOT EXISTS (SELECT 1 FROM folders WHERE parent_id = ${id})
              RETURNING id
            `.pipe(
              decodeIds,
              Effect.flatMap((deleted) =>
                deleted.length > 0 ? searchIndex.remove([id]) : Effect.void,
              ),
            ),
          ),
      });
    }),
  );
}

import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Schema, type Stream } from "effect";
import { SqlClient, type SqlError } from "effect/sql";
import { FileKind } from "#bridge/file-kinds.ts";
import { FileSummary, type Provenance } from "#bridge/files.ts";
import { BlobStore } from "#main/files/blob-store.ts";
import { findProvenance } from "#main/files/provenance.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { makeChangeSignals } from "#main/storage/change-signals.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

interface FileEntry {
  readonly id: string;
  readonly kind: FileKind;
  readonly name: string;
  readonly searchText: string;
}

type Statement = Effect.Effect<unknown, SqlError.SqlError>;

export class Files extends Context.Service<
  Files,
  {
    readonly changes: (kind: FileKind) => Stream.Stream<number>;
    readonly find: (id: string) => Effect.Effect<FileSummary | null>;
    readonly newest: (limit: number) => Effect.Effect<ReadonlyArray<FileSummary>>;
    readonly create: (file: FileEntry, content: Statement) => Effect.Effect<void>;
    readonly update: (file: FileEntry, content: Statement) => Effect.Effect<void>;
    readonly rename: (id: string, name: string) => Effect.Effect<void>;
    readonly move: (ids: ReadonlyArray<string>, folder: string | null) => Effect.Effect<void>;
    readonly delete: (ids: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly provenance: (id: string) => Effect.Effect<Provenance | null>;
  }
>()("@jaquelene/desktop/Files") {
  static readonly layer = Layer.effect(Files)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const searchIndex = yield* SearchIndex;
      const blobStore = yield* BlobStore;
      const writeAheadLog = yield* WriteAheadLog;
      const signals = yield* makeChangeSignals;

      const decodeKinds = decodeRows(Schema.Struct({ kind: FileKind }));
      const decodeSummaries = decodeRows(FileSummary);

      const write = (
        changed: Effect.Effect<ReadonlyArray<{ kind: FileKind }>, SqlError.SqlError>,
      ) =>
        changed.pipe(
          sql.withTransaction,
          Effect.flatMap((rows) =>
            Effect.forEach(new Set(rows.map(({ kind }) => kind)), signals.announce, {
              discard: true,
            }),
          ),
          runQuery,
        );

      const index = ({ id, kind, name, searchText }: FileEntry) =>
        searchIndex.index({ kind, id, title: name, body: searchText });

      const pruneFolders = sql`
        DELETE FROM folders
        WHERE id NOT IN (SELECT folder_id FROM files WHERE folder_id IS NOT NULL)
      `;

      const ensureFolder = (folder: string | null) =>
        folder === null
          ? Effect.void
          : sql`
              INSERT INTO folders ${sql.insert({ id: randomUUID(), name: folder })}
              ON CONFLICT (name) DO NOTHING
            `;

      return Files.of({
        changes: signals.changes,
        find: (id) =>
          sql`SELECT id, kind, name FROM files WHERE id = ${id}`.pipe(
            decodeSummaries,
            Effect.map(([file]) => file ?? null),
            runQuery,
          ),
        newest: (limit) =>
          sql`SELECT id, kind, name FROM files ORDER BY updated_at DESC LIMIT ${limit}`.pipe(
            decodeSummaries,
            runQuery,
          ),
        create: (file, content) => {
          const now = Date.now();
          const { id, kind, name } = file;
          return write(
            sql`
              INSERT INTO files ${sql.insert({ id, kind, name, createdAt: now, updatedAt: now })}
              RETURNING kind
            `.pipe(decodeKinds, Effect.tap(content), Effect.tap(index(file))),
          );
        },
        update: (file, content) =>
          write(
            sql`
              UPDATE files SET name = ${file.name}, updated_at = ${Date.now()}
              WHERE id = ${file.id}
              RETURNING kind
            `.pipe(
              decodeKinds,
              Effect.tap((rows) =>
                rows.length > 0 ? Effect.andThen(content, index(file)) : Effect.void,
              ),
            ),
          ),
        rename: (id, name) =>
          write(
            sql`UPDATE files SET name = ${name} WHERE id = ${id} RETURNING kind`.pipe(
              decodeKinds,
              Effect.tap(searchIndex.retitle(id, name)),
            ),
          ),
        move: (ids, folder) =>
          write(
            Effect.andThen(
              ensureFolder(folder),
              sql`
                UPDATE files SET folder_id = (SELECT id FROM folders WHERE name = ${folder})
                WHERE ${sql.in("id", ids)}
                RETURNING kind
              `.pipe(decodeKinds, Effect.tap(pruneFolders)),
            ),
          ),
        delete: Effect.fnUntraced(function* (ids) {
          if (ids.length === 0) return;
          const blobIds = yield* blobStore.blobsOf(ids);
          yield* write(
            sql`DELETE FROM files WHERE ${sql.in("id", ids)} RETURNING kind`.pipe(
              decodeKinds,
              Effect.tap(pruneFolders),
              Effect.tap(searchIndex.remove(ids)),
            ),
          );
          yield* blobStore.removeUnreferenced(blobIds);
          yield* writeAheadLog.truncate;
        }),
        provenance: (id) => runQuery(findProvenance(sql, id)),
      });
    }),
  );
}

import { createHash } from "node:crypto";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { createRenditionCache } from "@jaquelene/imaging";
import { Context, Duration, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { fitRenditionSize, renditionSizes } from "#bridge/assets.ts";
import { listFiles } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { dataPath, readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { nullIfMissing, tryStorage } from "#main/storage/storage-error.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

export const blobDirectory = "blobs";
const strayGrace = Duration.toMillis("1 day");
const renditionCacheLimit = 1024 ** 3;
const preparedRenditionSizes = [64, 256, 512];

const decodeBlobIds = decodeRows(Schema.Struct({ blobId: Schema.String }));

function blobFile(blobId: string) {
  return path.join(blobDirectory, blobId);
}

async function findStrayFiles(knownIds: ReadonlySet<string>, cutoff: number) {
  const files = await listFiles(dataPath(blobDirectory));
  const stray = await Promise.all(
    files.map(async (file) => {
      if (knownIds.has(path.basename(file))) return [];
      const stats = await nullIfMissing(stat(file));
      return stats && stats.mtimeMs < cutoff ? [file] : [];
    }),
  );
  return stray.flat();
}

export class BlobStore extends Context.Service<
  BlobStore,
  {
    readonly write: (data: Buffer) => Effect.Effect<string>;
    readonly read: (blobId: string) => Effect.Effect<Buffer | null>;
    readonly readRendition: (blobId: string, pixels: number) => Effect.Effect<Buffer | null>;
    readonly prepareRenditions: (blobId: string) => Effect.Effect<void>;
    readonly referencedBy: (fileIds: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<string>>;
    readonly collect: (blobIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/BlobStore") {
  static readonly layer = Layer.effect(BlobStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const renditions = createRenditionCache({
        directory: dataPath("ImageCache"),
        limitBytes: renditionCacheLimit,
        sizes: renditionSizes,
      });

      const findReferenced = (blobIds: ReadonlyArray<string>) =>
        sql`
          SELECT DISTINCT blob_id FROM image_contents WHERE ${sql.in("blob_id", blobIds)}
        `.pipe(decodeBlobIds);

      const removeStrayFiles = Effect.gen(function* () {
        const rows = yield* sql`SELECT DISTINCT blob_id FROM image_contents`.pipe(decodeBlobIds);
        const knownIds = new Set(rows.map(({ blobId }) => blobId));
        const stray = yield* tryStorage(() => findStrayFiles(knownIds, Date.now() - strayGrace));
        yield* tryStorage(() => Promise.all(stray.map((file) => rm(file, { force: true }))));
      }).pipe(
        waitWhileBusy,
        Effect.catch((error) => logFailure("Couldn't remove leftover files", error)),
      );

      const pruneRenditions = Effect.tryPromise(renditions.prune).pipe(
        Effect.catch((error) => logFailure("Couldn't prune the image cache", error)),
      );

      yield* Effect.forkScoped(Effect.andThen(removeStrayFiles, pruneRenditions));

      const read = (blobId: string) =>
        Effect.orElseSucceed(readDataFile(blobFile(blobId)), () => null);

      const runPromise = Effect.runPromiseWith(yield* Effect.context());

      const readRendition = (blobId: string, pixels: number) =>
        Effect.promise(() =>
          renditions
            .resolve(blobId, fitRenditionSize(pixels), () => runPromise(read(blobId)))
            .catch(() => null),
        );

      return BlobStore.of({
        write: Effect.fnUntraced(function* (data) {
          const blobId = createHash("sha256").update(data).digest("hex");
          yield* Effect.orDie(writeDataFile(blobFile(blobId), data));
          return blobId;
        }),
        read,
        readRendition,
        prepareRenditions: (blobId) =>
          Effect.forEach(preparedRenditionSizes, (size) => readRendition(blobId, size), {
            discard: true,
          }),
        referencedBy: (fileIds) =>
          sql`
            SELECT DISTINCT blob_id FROM image_contents WHERE ${sql.in("file_id", fileIds)}
          `.pipe(
            decodeBlobIds,
            Effect.map((rows) => rows.map(({ blobId }) => blobId)),
            runQuery,
          ),
        collect: Effect.fnUntraced(function* (blobIds) {
          if (blobIds.length === 0) return;
          const referenced = new Set(
            (yield* runQuery(findReferenced(blobIds))).map(({ blobId }) => blobId),
          );
          yield* Effect.forEach(
            blobIds.filter((blobId) => !referenced.has(blobId)),
            (blobId) =>
              Effect.andThen(
                removeDataFile(blobFile(blobId)).pipe(
                  Effect.catch((error) => logFailure("Couldn't remove a file", error)),
                ),
                Effect.promise(() => renditions.forget(blobId)),
              ),
            { discard: true },
          );
        }),
      });
    }),
  );
}

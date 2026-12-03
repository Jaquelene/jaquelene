import { createHash } from "node:crypto";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { normalizeImage } from "@jaquelene/imaging";
import { Context, Duration, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { Asset, UnsupportedAsset } from "#bridge/assets.ts";
import { listFiles } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { dataPath, readDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { nullIfMissing, tryStorage } from "#main/storage/storage-error.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

export const assetDirectory = "assets";
const maxBytes = 20 * 1024 * 1024;
const strayGrace = Duration.toMillis("1 day");

function assetFile(assetId: string) {
  return path.join(assetDirectory, assetId);
}

async function findStrayFiles(knownIds: ReadonlySet<string>, cutoff: number) {
  const files = await listFiles(dataPath(assetDirectory));
  const stray = await Promise.all(
    files.map(async (file) => {
      if (knownIds.has(path.basename(file))) return [];
      const stats = await nullIfMissing(stat(file));
      return stats && stats.mtimeMs < cutoff ? [file] : [];
    }),
  );
  return stray.flat();
}

export interface StoredAsset {
  mime: string;
  data: Buffer;
}

export class Assets extends Context.Service<
  Assets,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Asset>>;
    readonly add: (bytes: Uint8Array, name: string) => Effect.Effect<string, UnsupportedAsset>;
    readonly read: (assetId: string) => Effect.Effect<StoredAsset | null>;
    readonly setReferences: (
      ownerId: string,
      assetIds: ReadonlyArray<string>,
    ) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Assets") {
  static readonly layer = Layer.effect(Assets)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findMime = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ mime: Schema.String }),
        execute: (assetId) => sql`SELECT mime FROM assets WHERE id = ${assetId}`,
      });

      const changeCount = yield* SubscriptionRef.make(0);

      const findAssets = SqlSchema.findAll({
        Request: Schema.Void,
        Result: Asset,
        execute: () => sql`SELECT id, name, width, height FROM assets ORDER BY created_at DESC`,
      });

      const removeStrayFiles = Effect.gen(function* () {
        const rows = yield* sql<{ id: string }>`SELECT id FROM assets`;
        const knownIds = new Set(rows.map(({ id }) => id));
        const stray = yield* tryStorage(() => findStrayFiles(knownIds, Date.now() - strayGrace));
        yield* tryStorage(() => Promise.all(stray.map((file) => rm(file, { force: true }))));
      }).pipe(
        waitWhileBusy,
        Effect.catch((error) => logFailure("Couldn't remove leftover image files", error)),
      );

      yield* Effect.forkScoped(removeStrayFiles);

      return Assets.of({
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => runQuery(findAssets(undefined))),
        ),
        add: Effect.fnUntraced(function* (bytes, name) {
          if (bytes.length > maxBytes) return yield* new UnsupportedAsset();
          const image = yield* Effect.promise(() => normalizeImage(bytes).catch(() => null));
          if (!image) return yield* new UnsupportedAsset();
          const { data, mime, width, height } = image;
          const id = createHash("sha256").update(data).digest("hex");
          yield* Effect.orDie(writeDataFile(assetFile(id), data));
          yield* runQuery(sql`
            INSERT INTO assets ${sql.insert({ id, name, mime, width, height, createdAt: Date.now() })}
            ON CONFLICT (id) DO UPDATE SET created_at = excluded.created_at
          `);
          yield* SubscriptionRef.update(changeCount, (count) => count + 1);
          return id;
        }),
        read: Effect.fnUntraced(function* (assetId) {
          const [stored] = yield* runQuery(findMime(assetId));
          if (!stored) return null;
          const data = yield* Effect.orElseSucceed(readDataFile(assetFile(assetId)), () => null);
          return data && { mime: stored.mime, data };
        }),
        setReferences: (ownerId, assetIds) =>
          Effect.gen(function* () {
            yield* sql`DELETE FROM asset_references WHERE owner_id = ${ownerId}`;
            yield* Effect.forEach(
              new Set(assetIds),
              (assetId) => sql`
                INSERT INTO asset_references (owner_id, asset_id)
                SELECT ${ownerId}, id FROM assets WHERE id = ${assetId}
              `,
              { discard: true },
            );
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}

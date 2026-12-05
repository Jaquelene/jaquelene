import { createHash } from "node:crypto";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { createRenditionCache, normalizeImage } from "@jaquelene/imaging";
import { Context, Duration, Effect, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { SqlClient } from "effect/sql";
import {
  Asset,
  fitRenditionSize,
  maxAssetBytes,
  type NamedAsset,
  type Provenance,
  renditionSizes,
  UnsupportedAsset,
} from "#bridge/assets.ts";
import { findProvenance, type NewProvenance, saveProvenance } from "#main/assets/provenance.ts";
import { listFiles } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { type SearchEntry, SearchIndex } from "#main/search/search-index.ts";
import { dataPath, readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { nullIfMissing, tryStorage } from "#main/storage/storage-error.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

const decodeIds = decodeRows(Schema.Struct({ id: Schema.String }));

export const assetDirectory = "assets";
const strayGrace = Duration.toMillis("1 day");
const renditionCacheLimit = 1024 ** 3;
const preparedRenditionSizes = [64, 256, 512];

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

function fileSearchEntry({ id, name }: NamedAsset): SearchEntry {
  return { kind: "file", id, title: name, body: "" };
}

export interface StoredAsset {
  mime: string;
  data: Buffer;
}

export class Assets extends Context.Service<
  Assets,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Asset>>;
    readonly add: (
      bytes: Uint8Array,
      name: string,
      provenance: NewProvenance | null,
    ) => Effect.Effect<string, UnsupportedAsset>;
    readonly read: (assetId: string) => Effect.Effect<StoredAsset | null>;
    readonly readRendition: (assetId: string, size: number) => Effect.Effect<Buffer | null>;
    readonly provenance: (assetId: string) => Effect.Effect<Provenance | null>;
    readonly rename: (assetId: string, name: string) => Effect.Effect<void>;
    readonly delete: (assetIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Assets") {
  static readonly layer = Layer.effect(Assets)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const searchIndex = yield* SearchIndex;

      const decodeMimes = decodeRows(Schema.Struct({ mime: Schema.String }));
      const findMime = (assetId: string) =>
        sql`SELECT mime FROM assets WHERE id = ${assetId}`.pipe(decodeMimes);

      const changeCount = yield* SubscriptionRef.make(0);
      const announceChange = SubscriptionRef.update(changeCount, (count) => count + 1);
      const renditions = createRenditionCache({
        directory: dataPath("ImageCache"),
        limitBytes: renditionCacheLimit,
        sizes: renditionSizes,
      });

      const decodeNames = decodeRows(Schema.Struct({ name: Schema.String }));
      const decodeAssets = decodeRows(Asset);
      const findAssets = sql`
          SELECT id, name, mime, width, height, created_at,
            CASE WHEN asset_provenance.asset_id IS NULL THEN 'imported' ELSE 'generated' END AS source
          FROM assets
          LEFT JOIN asset_provenance ON asset_provenance.asset_id = assets.id
          ORDER BY created_at DESC
        `.pipe(decodeAssets);

      const removeStrayFiles = Effect.gen(function* () {
        const rows = yield* sql`SELECT id FROM assets`.pipe(decodeIds);
        const knownIds = new Set(rows.map(({ id }) => id));
        const stray = yield* tryStorage(() => findStrayFiles(knownIds, Date.now() - strayGrace));
        yield* tryStorage(() => Promise.all(stray.map((file) => rm(file, { force: true }))));
      }).pipe(
        waitWhileBusy,
        Effect.catch((error) => logFailure("Couldn't remove leftover image files", error)),
      );

      const pruneRenditions = Effect.tryPromise(renditions.prune).pipe(
        Effect.catch((error) => logFailure("Couldn't prune the image cache", error)),
      );

      yield* Effect.forkScoped(Effect.andThen(removeStrayFiles, pruneRenditions));

      const read = Effect.fnUntraced(function* (assetId: string) {
        const [stored] = yield* runQuery(findMime(assetId));
        if (!stored) return null;
        const data = yield* Effect.orElseSucceed(readDataFile(assetFile(assetId)), () => null);
        return data && { mime: stored.mime, data };
      });

      const runPromise = Effect.runPromiseWith(yield* Effect.context());
      const scope = yield* Effect.scope;

      const readRendition = (assetId: string, pixels: number) =>
        Effect.promise(() =>
          renditions
            .resolve(assetId, fitRenditionSize(pixels), () =>
              runPromise(read(assetId)).then((asset) => asset?.data ?? null),
            )
            .catch(() => null),
        );

      const prepareRenditions = (assetId: string) =>
        Effect.forEach(preparedRenditionSizes, (size) => readRendition(assetId, size), {
          discard: true,
        });

      return Assets.of({
        changes: SubscriptionRef.changes(changeCount).pipe(
          Stream.mapEffect(() => runQuery(findAssets)),
        ),
        add: Effect.fnUntraced(function* (bytes, name, provenance) {
          if (bytes.length > maxAssetBytes) return yield* new UnsupportedAsset();
          const image = yield* Effect.promise(() => normalizeImage(bytes).catch(() => null));
          if (!image) return yield* new UnsupportedAsset();
          const { data, mime, width, height } = image;
          const id = createHash("sha256").update(data).digest("hex");
          yield* Effect.orDie(writeDataFile(assetFile(id), data));
          yield* sql`
            INSERT INTO assets ${sql.insert({ id, name, mime, width, height, createdAt: Date.now() })}
            ON CONFLICT (id) DO UPDATE SET created_at = excluded.created_at
            RETURNING name
          `.pipe(
            decodeNames,
            Effect.flatMap(([stored]) =>
              searchIndex.index(fileSearchEntry({ id, name: stored?.name ?? name })),
            ),
            Effect.andThen(provenance ? saveProvenance(sql, id, provenance) : Effect.void),
            sql.withTransaction,
            runQuery,
          );
          yield* announceChange;
          yield* Effect.forkIn(prepareRenditions(id), scope);
          return id;
        }),
        read,
        readRendition,
        provenance: (assetId) => runQuery(findProvenance(sql, assetId)),
        rename: (assetId, name) =>
          Effect.andThen(
            sql`UPDATE assets SET name = ${name} WHERE id = ${assetId}`,
            searchIndex.retitle(assetId, name),
          ).pipe(sql.withTransaction, Effect.andThen(announceChange), runQuery),
        delete: Effect.fnUntraced(function* (assetIds) {
          yield* Effect.andThen(
            sql`DELETE FROM assets WHERE ${sql.in("id", assetIds)}`,
            searchIndex.remove(assetIds),
          ).pipe(sql.withTransaction, runQuery);
          yield* announceChange;
          yield* Effect.forEach(
            assetIds,
            (assetId) =>
              Effect.andThen(
                removeDataFile(assetFile(assetId)).pipe(
                  Effect.catch((error) => logFailure("Couldn't remove an image file", error)),
                ),
                Effect.promise(() => renditions.forget(assetId)),
              ),
            { discard: true },
          );
        }),
      });
    }),
  );
}

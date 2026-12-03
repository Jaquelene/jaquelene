import { createHash } from "node:crypto";
import { rm, stat } from "node:fs/promises";
import path from "node:path";
import { Context, Duration, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { UnsupportedAsset } from "#bridge/assets.ts";
import { listFiles } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { dataPath, readDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { nullIfMissing, tryStorage } from "#main/storage/storage-error.ts";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

export const assetDirectory = "assets";
const maxBytes = 20 * 1024 * 1024;
const unusedGrace = Duration.toMillis("1 day");

const formats = [
  { mime: "image/png", signature: [[0, Buffer.from("89504e470d0a1a0a", "hex")]] },
  { mime: "image/jpeg", signature: [[0, Buffer.from("ffd8ff", "hex")]] },
  { mime: "image/gif", signature: [[0, Buffer.from("GIF8")]] },
  {
    mime: "image/webp",
    signature: [
      [0, Buffer.from("RIFF")],
      [8, Buffer.from("WEBP")],
    ],
  },
] as const;

function detectMime(data: Buffer) {
  return formats.find(({ signature }) =>
    signature.every(([offset, bytes]) =>
      data.subarray(offset, offset + bytes.length).equals(bytes),
    ),
  )?.mime;
}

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
    readonly add: (bytes: Uint8Array) => Effect.Effect<string, UnsupportedAsset>;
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

      const removeUnused = Effect.gen(function* () {
        const cutoff = Date.now() - unusedGrace;
        yield* sql`
          DELETE FROM assets
          WHERE created_at < ${cutoff} AND id NOT IN (SELECT asset_id FROM asset_references)
        `;
        const rows = yield* sql<{ id: string }>`SELECT id FROM assets`;
        const knownIds = new Set(rows.map(({ id }) => id));
        const stray = yield* tryStorage(() => findStrayFiles(knownIds, cutoff));
        yield* tryStorage(() => Promise.all(stray.map((file) => rm(file, { force: true }))));
      }).pipe(
        waitWhileBusy,
        Effect.catch((error) => logFailure("Couldn't remove unused images", error)),
      );

      yield* Effect.forkScoped(removeUnused);

      return Assets.of({
        add: Effect.fnUntraced(function* (bytes) {
          const data = Buffer.from(bytes);
          const mime = detectMime(data);
          if (!mime || data.length > maxBytes) return yield* new UnsupportedAsset();
          const id = createHash("sha256").update(data).digest("hex");
          const [stored] = yield* runQuery(findMime(id));
          if (!stored) yield* Effect.orDie(writeDataFile(assetFile(id), data));
          yield* runQuery(sql`
            INSERT INTO assets ${sql.insert({ id, mime, createdAt: Date.now() })}
            ON CONFLICT (id) DO UPDATE SET created_at = excluded.created_at
          `);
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

import { randomUUID } from "node:crypto";
import { normalizeImage } from "@jaquelene/imaging";
import { Context, Effect, Layer, Schema, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { ImageFile, maxImageBytes, type Provenance, UnsupportedImage } from "#bridge/images.ts";
import { BlobStore } from "#main/files/blob-store.ts";
import { Files } from "#main/files/files.ts";
import {
  findProvenance,
  type NewProvenance,
  saveProvenance,
} from "#main/files/image-provenance.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const kind = "image";

interface StoredImage {
  mime: string;
  data: Buffer;
}

export class ImageStore extends Context.Service<
  ImageStore,
  {
    readonly changes: Stream.Stream<ReadonlyArray<ImageFile>>;
    readonly add: (
      bytes: Uint8Array,
      name: string,
      provenance: NewProvenance | null,
    ) => Effect.Effect<string, UnsupportedImage>;
    readonly read: (id: string) => Effect.Effect<StoredImage | null>;
    readonly readRendition: (id: string, pixels: number) => Effect.Effect<Buffer | null>;
    readonly provenance: (id: string) => Effect.Effect<Provenance | null>;
  }
>()("@jaquelene/desktop/ImageStore") {
  static readonly layer = Layer.effect(ImageStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const files = yield* Files;
      const blobStore = yield* BlobStore;
      const scope = yield* Effect.scope;

      const findImages = sql`
        SELECT
          files.id, files.name, image_contents.mime, image_contents.width,
          image_contents.height, files.created_at,
          CASE WHEN image_provenance.file_id IS NULL THEN 'imported' ELSE 'generated' END AS source
        FROM files
        JOIN image_contents ON image_contents.file_id = files.id
        LEFT JOIN image_provenance ON image_provenance.file_id = files.id
        ORDER BY files.created_at DESC
      `.pipe(decodeRows(ImageFile));

      const decodeBlobs = decodeRows(Schema.Struct({ blobId: Schema.String, mime: Schema.String }));
      const findBlob = (id: string) =>
        sql`SELECT blob_id, mime FROM image_contents WHERE file_id = ${id}`.pipe(
          decodeBlobs,
          Effect.map(([blob]) => blob ?? null),
          runQuery,
        );

      return ImageStore.of({
        changes: files.changes(kind).pipe(
          Stream.mapEffect(() => runQuery(findImages)),
          Stream.changes,
        ),
        add: Effect.fnUntraced(function* (bytes, name, provenance) {
          if (bytes.length > maxImageBytes) return yield* new UnsupportedImage();
          const image = yield* Effect.promise(() => normalizeImage(bytes).catch(() => null));
          if (!image) return yield* new UnsupportedImage();
          const { data, mime, width, height } = image;
          const blobId = yield* blobStore.write(data);
          const id = randomUUID();
          yield* files.create(
            { id, kind, name, searchText: "" },
            Effect.andThen(
              sql`INSERT INTO image_contents ${sql.insert({ fileId: id, blobId, mime, width, height })}`,
              provenance ? saveProvenance(sql, id, provenance) : Effect.void,
            ),
          );
          yield* Effect.forkIn(blobStore.prepareRenditions(blobId), scope);
          return id;
        }),
        read: Effect.fnUntraced(function* (id) {
          const blob = yield* findBlob(id);
          if (!blob) return null;
          const data = yield* blobStore.read(blob.blobId);
          return data && { mime: blob.mime, data };
        }),
        readRendition: (id, pixels) =>
          Effect.flatMap(findBlob(id), (blob) =>
            blob ? blobStore.readRendition(blob.blobId, pixels) : Effect.succeed(null),
          ),
        provenance: (id) => runQuery(findProvenance(sql, id)),
      });
    }),
  );
}

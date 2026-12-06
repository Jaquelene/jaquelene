import { toPlainText } from "@jaquelene/markdown/plain-text";
import { Effect, Schema, Stream } from "effect";
import { SqlClient } from "effect/sql";
import type { ListedFile } from "#bridge/entries.ts";
import { fileKinds, FileSource } from "#bridge/file-kinds.ts";
import type { Library } from "#bridge/file-query.ts";
import { Files } from "#main/files/files.ts";
import { Folders } from "#main/files/folders.ts";
import { sourceColumn } from "#main/files/provenance.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const excerptSource = 600;
const excerptLength = 280;

const LibraryRow = Schema.Struct({
  kind: Schema.Literals(fileKinds),
  id: Schema.String,
  name: Schema.String,
  folderId: Schema.NullOr(Schema.String),
  createdAt: Schema.Number,
  text: Schema.NullOr(Schema.String),
  mime: Schema.NullOr(Schema.String),
  width: Schema.NullOr(Schema.Number),
  height: Schema.NullOr(Schema.Number),
  source: FileSource,
});
type LibraryRow = typeof LibraryRow.Type;

function toListedFile({ kind, text, mime, width, height, ...file }: LibraryRow): ListedFile {
  return kind === "document"
    ? {
        kind,
        ...file,
        excerpt: toPlainText(text ?? "")
          .trim()
          .slice(0, excerptLength),
      }
    : { kind, ...file, mime: mime ?? "", width: width ?? 0, height: height ?? 0 };
}

export const makeLibrary = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const files = yield* Files;
  const folders = yield* Folders;

  const findFiles = sql`
    SELECT
      files.kind, files.id, files.name, files.folder_id, files.created_at,
      substr(document_contents.text, 1, ${excerptSource}) AS text,
      image_contents.mime, image_contents.width, image_contents.height,
      ${sourceColumn(sql)}
    FROM files
    LEFT JOIN document_contents ON document_contents.file_id = files.id
    LEFT JOIN image_contents ON image_contents.file_id = files.id
    LEFT JOIN file_provenance ON file_provenance.file_id = files.id
  `.pipe(
    decodeRows(LibraryRow),
    Effect.map((rows) => rows.map(toListedFile)),
    runQuery,
  );

  const fileChanges = files.changes().pipe(Stream.mapEffect(() => findFiles));

  return Stream.zipLatest(folders.changes, fileChanges).pipe(
    Stream.map(([folderList, fileList]): Library => ({ folders: folderList, files: fileList })),
  );
});

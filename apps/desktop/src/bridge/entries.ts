import { Schema } from "effect";
import { getDocumentName } from "#bridge/documents.ts";
import { fileKinds } from "#bridge/file-kinds.ts";
import { Folder, getFolderName } from "#bridge/folders.ts";
import { getImageName, ImageFile } from "#bridge/images.ts";

export const FolderEntry = Schema.Struct({ kind: Schema.Literal("folder"), ...Folder.fields });
export type FolderEntry = typeof FolderEntry.Type;

export const DocumentEntry = Schema.Struct({
  kind: Schema.Literal("document"),
  id: Schema.String,
  name: Schema.String,
  folderId: Schema.NullOr(Schema.String),
  createdAt: Schema.Number,
  excerpt: Schema.String,
});
export type DocumentEntry = typeof DocumentEntry.Type;

export const ImageEntry = Schema.Struct({ kind: Schema.Literal("image"), ...ImageFile.fields });
export type ImageEntry = typeof ImageEntry.Type;

export const ListedFile = Schema.Union([DocumentEntry, ImageEntry]);
export type ListedFile = typeof ListedFile.Type;

export const Entry = Schema.Union([FolderEntry, DocumentEntry, ImageEntry]);
export type Entry = typeof Entry.Type;

export const EntryKind = Schema.Literals(["folder", ...fileKinds]);
export type EntryKind = typeof EntryKind.Type;

export const EntrySummary = Schema.Struct({
  kind: EntryKind,
  id: Schema.String,
  name: Schema.String,
});
export type EntrySummary = typeof EntrySummary.Type;

const nameGetters: { [Kind in EntryKind]: (entry: Pick<Entry, "name">) => string } = {
  folder: getFolderName,
  document: getDocumentName,
  image: getImageName,
};

export function getEntryName({ kind, name }: Pick<Entry, "kind" | "name">) {
  return nameGetters[kind]({ name });
}

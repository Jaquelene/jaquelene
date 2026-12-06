import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChatKind } from "#bridge/chats.ts";
import { FileKind } from "#bridge/file-kinds.ts";

export const NamedFile = Schema.Struct({ id: Schema.String, name: Schema.String });
export type NamedFile = typeof NamedFile.Type;

export const FileSummary = Schema.Struct({ ...NamedFile.fields, kind: FileKind });
export type FileSummary = typeof FileSummary.Type;

export const fileLinkPrefix = "file:";
const label = String.raw`(?:\\.|[^\\[\]])*`;
const fileReference = new RegExp(
  String.raw`(!?)\[(${label}(?:\[${label}\]${label})*)\]\(${fileLinkPrefix}([^()\s]+)\)`,
  "g",
);

export function getFileLink(id: string) {
  return fileLinkPrefix + id;
}

export function findFileId(url: string) {
  return url.startsWith(fileLinkPrefix) ? url.slice(fileLinkPrefix.length) : undefined;
}

function findFileIds(text: string, embedded: boolean) {
  return Array.from(text.matchAll(fileReference)).flatMap(([, embed, , id]) =>
    Boolean(embed) === embedded ? [id] : [],
  );
}

export function findLinkedFileIds(text: string) {
  return findFileIds(text, false);
}

export function findEmbeddedFileIds(text: string) {
  return findFileIds(text, true);
}

export function findReferencedFileIds(text: string) {
  return Array.from(text.matchAll(fileReference), ([, , , id]) => id);
}

export function replaceFileLinks(
  text: string,
  replace: (link: { label: string; id: string; text: string }) => string,
) {
  return text.replace(fileReference, (reference, embed: string, label: string, id: string) =>
    embed ? reference : replace({ label, id, text: reference }),
  );
}

export const filePlaces = ["scenarios", "campaigns", "documents", "chats"] as const;
export type FilePlace = (typeof filePlaces)[number];

const Use = Schema.Struct({ id: Schema.String, name: Schema.String });
export type Use = typeof Use.Type;

export const FileUsage = Schema.Struct({
  scenarios: Schema.Array(Use),
  campaigns: Schema.Array(Use),
  documents: Schema.Array(Use),
  chats: Schema.Array(Use),
  campaignIds: Schema.Array(Schema.String),
});
export type FileUsage = typeof FileUsage.Type;

export type UsageByFile = Readonly<Record<string, FileUsage>>;

const noUsage: FileUsage = {
  scenarios: [],
  campaigns: [],
  documents: [],
  chats: [],
  campaignIds: [],
};

export function usageOf(usage: UsageByFile, fileId: string) {
  return usage[fileId] ?? noUsage;
}

export const Provenance = Schema.Struct({
  chat: Schema.NullOr(Schema.Struct({ id: Schema.String, kind: ChatKind, title: Schema.String })),
  prompt: Schema.NullOr(Schema.String),
  provider: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  referenceIds: Schema.Array(Schema.String),
});
export type Provenance = typeof Provenance.Type;

const FileTargets = { fileIds: Schema.Array(Schema.String) };

export class FileRpcs extends RpcGroup.make(
  Rpc.make("RenameFile", { payload: NamedFile.fields }),
  Rpc.make("MoveFiles", { payload: { ...FileTargets, folderId: Schema.NullOr(Schema.String) } }),
  Rpc.make("DeleteFiles", { payload: FileTargets }),
  Rpc.make("WatchFileUsage", {
    success: Schema.Record(Schema.String, FileUsage),
    stream: true,
  }),
  Rpc.make("GetFileProvenance", {
    payload: { id: Schema.String },
    success: Schema.NullOr(Provenance),
  }),
) {}

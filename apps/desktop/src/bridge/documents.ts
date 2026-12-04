import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const DocumentSummary = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
});
export type DocumentSummary = typeof DocumentSummary.Type;

export const Document = Schema.Struct({
  ...DocumentSummary.fields,
  text: Schema.String,
});
export type Document = typeof Document.Type;

export const LibraryDocumentSummary = Schema.Struct({
  ...DocumentSummary.fields,
  folder: Schema.NullOr(Schema.String),
});
export type LibraryDocumentSummary = typeof LibraryDocumentSummary.Type;

export const defaultDocumentName = "Untitled";

export function getDocumentName({ name }: Pick<DocumentSummary, "name">) {
  return name.trim() || defaultDocumentName;
}

export const documentUrlPrefix = "document:";
const linkText = String.raw`(?:\\.|[^\\[\]])*`;
const documentLink = new RegExp(
  String.raw`\[(${linkText}(?:\[${linkText}\]${linkText})*)\]\(${documentUrlPrefix}([^()\s]+)\)`,
  "g",
);

export function getDocumentUrl(id: string) {
  return documentUrlPrefix + id;
}

export function findDocumentId(url: string) {
  return url.startsWith(documentUrlPrefix) ? url.slice(documentUrlPrefix.length) : undefined;
}

export function findLinkedDocumentIds(text: string) {
  return Array.from(text.matchAll(documentLink), ([, , id]) => id);
}

export function createDocumentLinkReplacer(documents: readonly DocumentSummary[]) {
  const names = new Map<string, string>();
  for (const document of documents) {
    if (!names.has(document.id)) names.set(document.id, getDocumentName(document));
  }
  return (text: string) =>
    text.replace(
      documentLink,
      (_link, label: string, id: string) => names.get(id) ?? label.replace(/\\(.)/g, "$1"),
    );
}

const DocumentTargets = { documentIds: Schema.Array(Schema.String) };

export const DocumentUses = Schema.Struct({
  linkingDocumentCount: Schema.Number,
  narratedCampaignTitles: Schema.Array(Schema.String),
  scenarioTitles: Schema.Array(Schema.String),
});
export type DocumentUses = typeof DocumentUses.Type;

export class DocumentRpcs extends RpcGroup.make(
  Rpc.make("WatchDocuments", { success: Schema.Array(LibraryDocumentSummary), stream: true }),
  Rpc.make("GetDocument", { payload: { id: Schema.String }, success: Schema.NullOr(Document) }),
  Rpc.make("CreateDocument", { payload: Document.fields }),
  Rpc.make("SaveDocument", { payload: Document.fields }),
  Rpc.make("GetDocumentUses", { payload: DocumentTargets, success: DocumentUses }),
  Rpc.make("MoveDocuments", {
    payload: { ...DocumentTargets, folder: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("DeleteDocuments", { payload: DocumentTargets }),
) {}

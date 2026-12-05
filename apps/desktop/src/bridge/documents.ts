import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { replaceFileLinks } from "#bridge/files.ts";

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

export const ListedDocument = Schema.Struct({
  ...DocumentSummary.fields,
  folderId: Schema.NullOr(Schema.String),
});
export type ListedDocument = typeof ListedDocument.Type;

export const defaultDocumentName = "Untitled";

export function getDocumentName({ name }: Pick<DocumentSummary, "name">) {
  return name.trim() || defaultDocumentName;
}

export function createDocumentLinkReplacer(
  documents: readonly DocumentSummary[],
  { keepsLinks = false } = {},
) {
  const names = new Map<string, string>();
  for (const document of documents) {
    if (!names.has(document.id)) names.set(document.id, getDocumentName(document));
  }
  return (text: string) =>
    replaceFileLinks(text, (link) => {
      const name = names.get(link.id);
      if (name === undefined) return link.label.replace(/\\(.)/g, "$1");
      return keepsLinks ? link.text : name;
    });
}

export class DocumentRpcs extends RpcGroup.make(
  Rpc.make("WatchDocuments", { success: Schema.Array(ListedDocument), stream: true }),
  Rpc.make("GetDocument", { payload: { id: Schema.String }, success: Schema.NullOr(Document) }),
  Rpc.make("CreateDocument", {
    payload: { ...Document.fields, folderId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("SaveDocument", { payload: Document.fields }),
) {}

import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { Document } from "#bridge/documents.ts";
import { toolInputs } from "#bridge/tool-steps.ts";
import { DocumentMatch, DocumentStore } from "#main/documents/document-store.ts";
import { cutText } from "#main/tools/tool-text.ts";

const SearchDocuments = Tool.make("SearchDocuments", {
  description:
    "Search the user's documents by name and text, newest first. Returns each match's id, name and a snippet. An empty query lists every document.",
  parameters: Schema.Struct(toolInputs.SearchDocuments),
  success: Schema.Array(DocumentMatch),
}).annotate(Tool.Readonly, true);

const ReadDocument = Tool.make("ReadDocument", {
  description:
    "Read a document's Markdown text. Links to other documents look like [Name](document:id). Very long text is cut, marked by isCut.",
  parameters: Schema.Struct(toolInputs.ReadDocument),
  success: Schema.Struct({ ...Document.fields, isCut: Schema.Boolean }),
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

export const DocumentToolkit = Toolkit.make(SearchDocuments, ReadDocument);

export const makeDocumentToolHandlers = Effect.gen(function* () {
  const store = yield* DocumentStore;

  return DocumentToolkit.of({
    SearchDocuments: ({ query }) => store.search(query),
    ReadDocument: ({ id }) =>
      Effect.flatMap(store.get(id), (document) =>
        document
          ? Effect.succeed({ ...document, ...cutText(document.text) })
          : Effect.fail("No document has this id."),
      ),
  });
});

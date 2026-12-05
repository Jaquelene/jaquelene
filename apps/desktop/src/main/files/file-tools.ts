import { toPlainText } from "@jaquelene/markdown/plain-text";
import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { type FileKind, fileKinds, isFileKind } from "#bridge/file-kinds.ts";
import { FileSummary } from "#bridge/files.ts";
import { toolInputs } from "#bridge/steps.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { Files } from "#main/files/files.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { modelParts, seenSize } from "#main/images/model-images.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { cutText, maxMatches, snippetLength, snippetTokens } from "#main/tools/tool-text.ts";

const notFound = "No file has this id.";

const FileMatch = Schema.Struct({ ...FileSummary.fields, snippet: Schema.NullOr(Schema.String) });

const ReadDocument = Schema.Struct({
  ...FileSummary.fields,
  kind: Schema.Literal("document"),
  text: Schema.String,
  isCut: Schema.Boolean,
});

const ReadImage = Schema.Struct({
  ...FileSummary.fields,
  kind: Schema.Literal("image"),
  image: Schema.Uint8ArrayFromBase64,
});

const ReadResult = Schema.Union([ReadDocument, ReadImage]);
type ReadResult = typeof ReadResult.Type;

function showRead(result: ReadResult) {
  if (result.kind === "document") return modelParts(result);
  const { image, ...fields } = result;
  return modelParts(fields, image);
}

const SearchFiles = Tool.make("SearchFiles", {
  description:
    "Search the user's files, documents and images, by name and, for documents, by text, best matches first. Returns each match's id, kind, name and, when a document's text matched, a snippet around it. An empty query lists the newest files.",
  parameters: Schema.Struct(toolInputs.SearchFiles),
  success: Schema.Array(FileMatch),
}).annotate(Tool.Readonly, true);

const ReadFile = Tool.make("ReadFile", {
  description:
    "Read one of the user's files by its id. A document returns its Markdown text, where links to other files look like [Name](file:id) and images look like ![Name](file:id); keep them in place. Very long text is cut, marked by isCut. An image is shown to you.",
  parameters: Schema.Struct(toolInputs.ReadFile),
  success: ReadResult,
  toModelOutput: showRead,
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

export const FileToolkit = Toolkit.make(SearchFiles, ReadFile);

export const makeFileToolHandlers = Effect.gen(function* () {
  const files = yield* Files;
  const documentStore = yield* DocumentStore;
  const imageStore = yield* ImageStore;
  const searchIndex = yield* SearchIndex;

  const readers: {
    [Kind in FileKind]: (file: FileSummary) => Effect.Effect<ReadResult, string>;
  } = {
    document: (file) =>
      Effect.flatMap(documentStore.get(file.id), (document) =>
        document
          ? Effect.succeed({ ...file, kind: "document", ...cutText(document.text) })
          : Effect.fail(notFound),
      ),
    image: (file) =>
      Effect.flatMap(imageStore.readRendition(file.id, seenSize), (image) =>
        image ? Effect.succeed({ ...file, kind: "image", image }) : Effect.fail(notFound),
      ),
  };

  const snippetOf = ({ id, kind }: FileSummary) =>
    kind === "document"
      ? Effect.map(documentStore.get(id), (document) =>
          document ? toPlainText(document.text).trim().slice(0, snippetLength) : null,
        )
      : Effect.succeed(null);

  return FileToolkit.of({
    SearchFiles: ({ query }) =>
      query.trim() === ""
        ? Effect.flatMap(files.newest(maxMatches), (newest) =>
            Effect.forEach(newest, (file) =>
              Effect.map(snippetOf(file), (snippet) => ({ ...file, snippet })),
            ),
          )
        : Effect.map(
            searchIndex.search(query, { kinds: fileKinds, limit: maxMatches, snippetTokens }),
            (results) =>
              results.flatMap(({ kind, id, title, snippet }) =>
                isFileKind(kind) ? [{ id, kind, name: title, snippet }] : [],
              ),
          ),
    ReadFile: ({ id }) =>
      Effect.flatMap(files.find(id), (file) =>
        file ? readers[file.kind](file) : Effect.fail(notFound),
      ),
  });
});

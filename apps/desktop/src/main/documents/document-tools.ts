import { randomUUID } from "node:crypto";
import { Effect, Result, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { Document } from "#bridge/documents.ts";
import { toolInputs } from "#bridge/steps.ts";
import { applyEdits } from "#main/documents/apply-edits.ts";
import { DocumentMatch, DocumentStore } from "#main/documents/document-store.ts";
import { type ApprovalOutcome, Approvals } from "#main/tools/approvals.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";
import { cutText } from "#main/tools/tool-text.ts";

const notFound = "No document has this id.";

const ChangeOutcome = Schema.Literals(["applied", "declined", "blocked"]);

const EditDocument = Tool.make("EditDocument", {
  description: `Propose an edit to a document as exact find-and-replace pairs. Each find must match the current text exactly once, so include enough surrounding text. outcome tells whether it was applied, declined by the user, or blocked because changes are turned off; when blocked, tell the user what you would change instead.`,
  parameters: Schema.Struct(toolInputs.EditDocument),
  success: Schema.Struct({ outcome: ChangeOutcome }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

const CreateDocument = Tool.make("CreateDocument", {
  description:
    "Propose a new document with a name and Markdown text. outcome tells whether it was applied, declined by the user, or blocked because changes are turned off; id is the new document's id when it was applied.",
  parameters: Schema.Struct(toolInputs.CreateDocument),
  success: Schema.Struct({ outcome: ChangeOutcome, id: Schema.NullOr(Schema.String) }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

const outcomeNames = { Applied: "applied", Declined: "declined", Blocked: "blocked" } as const;

function settle(outcome: ApprovalOutcome) {
  return outcome._tag === "Failed"
    ? Effect.fail(outcome.message)
    : Effect.succeed(outcomeNames[outcome._tag]);
}

const SearchDocuments = Tool.make("SearchDocuments", {
  description:
    "Search the user's documents by name and text, newest first. Returns each match's id, name and a snippet. An empty query lists every document.",
  parameters: Schema.Struct(toolInputs.SearchDocuments),
  success: Schema.Array(DocumentMatch),
}).annotate(Tool.Readonly, true);

const ReadDocument = Tool.make("ReadDocument", {
  description: `Read a document's Markdown text. Links to other documents look like [Name](document:id) and images look like ![Name](asset:id), which you can look at with ViewImage; keep them in place. Very long text is cut, marked by isCut.`,
  parameters: Schema.Struct(toolInputs.ReadDocument),
  success: Schema.Struct({ ...Document.fields, isCut: Schema.Boolean }),
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

export const DocumentToolkit = Toolkit.make(
  SearchDocuments,
  ReadDocument,
  EditDocument,
  CreateDocument,
);

export const makeDocumentToolHandlers = Effect.gen(function* () {
  const store = yield* DocumentStore;
  const approvals = yield* Approvals;

  const editLatest = (id: string, edits: Parameters<typeof applyEdits>[1]) =>
    Effect.gen(function* () {
      const latest = yield* store.get(id);
      if (!latest) return yield* Effect.fail("The document was deleted.");
      const text = applyEdits(latest.text, edits);
      if (Result.isFailure(text)) {
        return yield* Effect.fail(
          `The document changed, so the edit no longer fits. ${text.failure}`,
        );
      }
      const edited = { ...latest, text: text.success };
      yield* store.save(edited);
      return { document: edited };
    });

  return DocumentToolkit.of({
    SearchDocuments: ({ query }) => store.search(query),
    ReadDocument: ({ id }) =>
      Effect.flatMap(store.get(id), (document) =>
        document
          ? Effect.succeed({ ...document, ...cutText(document.text) })
          : Effect.fail(notFound),
      ),
    EditDocument: ({ id, edits }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const document = yield* store.get(id);
        if (!document) return yield* Effect.fail(notFound);
        const after = applyEdits(document.text, edits);
        if (Result.isFailure(after)) return yield* Effect.fail(after.failure);
        const outcome = yield* approvals.request(
          chatId,
          {
            _tag: "EditDocument",
            documentId: id,
            name: document.name,
            before: document.text,
            after: after.success,
          },
          editLatest(id, edits),
        );
        return { outcome: yield* settle(outcome) };
      }),
    CreateDocument: ({ name, text }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const document = { id: randomUUID(), name, text };
        const outcome = yield* approvals.request(
          chatId,
          { _tag: "CreateDocument", name, text },
          Effect.as(store.create(document), { document }),
        );
        const settled = yield* settle(outcome);
        return { outcome: settled, id: settled === "applied" ? document.id : null };
      }),
  });
});

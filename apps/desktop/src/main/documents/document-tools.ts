import { randomUUID } from "node:crypto";
import { Effect, Result, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { toolInputs } from "#bridge/steps.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { applyEdits } from "#main/documents/apply-edits.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import {
  Approvals,
  ChangeOutcome,
  changeOutcomeHelp,
  settleOutcome,
} from "#main/tools/approvals.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const notFound = "No document has this id.";

const EditDocument = Tool.make("EditDocument", {
  description: `Propose an edit to a document as exact find-and-replace pairs. Each find must match the current text exactly once, so include enough surrounding text. ${changeOutcomeHelp}`,
  parameters: Schema.Struct(toolInputs.EditDocument),
  success: Schema.Struct({ outcome: ChangeOutcome }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

const CreateDocument = Tool.make("CreateDocument", {
  description: `Propose a new document with a name and Markdown text. ${changeOutcomeHelp} id is the new document's id when it was applied.`,
  parameters: Schema.Struct(toolInputs.CreateDocument),
  success: Schema.Struct({ outcome: ChangeOutcome, id: Schema.NullOr(Schema.String) }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

export const DocumentToolkit = Toolkit.make(EditDocument, CreateDocument);

export const makeDocumentToolHandlers = Effect.gen(function* () {
  const store = yield* DocumentStore;
  const chatStore = yield* ChatStore;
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
      return [edited];
    });

  return DocumentToolkit.of({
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
        return { outcome: yield* settleOutcome(outcome) };
      }),
    CreateDocument: ({ name, text }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const choice = (yield* chatStore.findHead(chatId))?.choice;
        const document = { id: randomUUID(), name, text };
        const provenance = {
          chatId,
          provider: choice?.provider ?? null,
          model: choice?.model ?? null,
          prompt: null,
          referenceIds: [],
        };
        const outcome = yield* approvals.request(
          chatId,
          { _tag: "CreateDocument", name, text },
          Effect.as(store.create(document, { folderId: null, provenance }), [document]),
        );
        const settled = yield* settleOutcome(outcome);
        return { outcome: settled, id: settled === "applied" ? document.id : null };
      }),
  });
});

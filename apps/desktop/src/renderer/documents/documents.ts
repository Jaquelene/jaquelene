import { toasts } from "@jaquelene/ui/toast";
import { linkOptions } from "@tanstack/react-router";
import type { Document } from "#bridge/documents.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend, readBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStoreSelection } from "#renderer/store.ts";
import { forgetVisits } from "#renderer/visits.ts";

export interface OpenDocument extends AutosavedStore<Document> {
  readonly persist?: () => Promise<void>;
}

export const documents = createLiveValue((backend) => backend.WatchDocuments());

export function useDocumentSummary(id: string | undefined) {
  return useStoreSelection(documents, (summaries) =>
    summaries?.find((summary) => summary.id === id),
  );
}

function getDocument(id: string, signal?: AbortSignal) {
  return callBackend((backend) => backend.GetDocument({ id }), signal);
}

function saveDocument(document: Document) {
  return callBackend((backend) => backend.SaveDocument(document));
}

export function documentLink(documentId: string) {
  return linkOptions({ to: "/library/documents/$documentId", params: { documentId } });
}

interface ShownDocument {
  readonly openDocument: OpenDocument;
  readonly show: (document: Document) => void;
}

const unsavedDocuments = new Set<OpenDocument>();
const shownDocuments = new Set<ShownDocument>();

export function showDocumentChanges(
  openDocument: OpenDocument,
  show: (document: Document) => void,
) {
  const shown = { openDocument, show };
  shownDocuments.add(shown);
  return () => void shownDocuments.delete(shown);
}

export function announceDocumentChange(document: Document) {
  for (const { openDocument, show } of shownDocuments) {
    if (openDocument.get().id === document.id) show(document);
  }
}

export async function refreshShownDocuments() {
  await Promise.all(
    Array.from(shownDocuments, async ({ openDocument, show }) => {
      if (openDocument.saveStatus.get() !== "saved") return;
      const current = openDocument.get();
      const latest = await getDocument(current.id);
      if (!latest || openDocument.get() !== current) return;
      if (latest.name !== current.name || latest.text !== current.text) show(latest);
    }),
  );
}

function createOpenDocument(
  document: Document,
  save = saveDocument,
  persist?: () => Promise<void>,
) {
  const openDocument: OpenDocument = { ...createAutosavedStore(document, save), persist };
  openDocument.saveStatus.subscribe(() => {
    if (openDocument.saveStatus.get() === "saved") unsavedDocuments.delete(openDocument);
    else unsavedDocuments.add(openDocument);
  });
  return openDocument;
}

function findUnsaved(id: string) {
  for (const openDocument of unsavedDocuments) {
    if (openDocument.get().id === id) return openDocument;
  }
}

export async function loadDocument(id: string, signal?: AbortSignal) {
  const unsaved = findUnsaved(id);
  if (unsaved) return unsaved;

  const document = await getDocument(id, signal);
  return document && createOpenDocument(document);
}

export async function saveDocuments() {
  const unsaved = Array.from(unsavedDocuments);
  await Promise.all(unsaved.map((document) => document.save()));
  if (unsaved.some(({ saveStatus }) => saveStatus.get() === "failed")) {
    throw new Error("Some documents couldn’t be saved");
  }
}

export function loadDocumentSummaries(signal?: AbortSignal) {
  return readBackend((backend) => backend.WatchDocuments(), signal);
}

export function createDocument(name: string) {
  const id = crypto.randomUUID();
  callBackend((backend) => backend.CreateDocument({ id, name, text: "" })).catch(() =>
    toasts.add({ title: "Couldn’t create the document" }),
  );
  return id;
}

export function createDraftDocument(onCreate?: (documentId: string) => void) {
  const id = crypto.randomUUID();
  let created: Promise<void> | undefined;

  function create(document: Document) {
    created ??= callBackend((backend) => backend.CreateDocument(document)).then(
      () => onCreate?.(id),
      (error: unknown) => {
        created = undefined;
        throw error;
      },
    );
    return created;
  }

  const draft = createOpenDocument(
    { id, name: "", text: "" },
    async (document) => {
      if (created) return created.then(() => saveDocument(document));
      if (document.name.trim() === "" && document.text.trim() === "") return;
      await create(document);
    },
    () => create(draft.get()),
  );
  unsavedDocuments.add(draft);
  return id;
}

export function moveDocuments(documentIds: readonly string[], folder: string | null) {
  callBackend((backend) => backend.MoveDocuments({ documentIds, folder })).catch(() =>
    toasts.add({
      title:
        documentIds.length === 1 ? "Couldn’t move the document" : "Couldn’t move the documents",
    }),
  );
}

export async function deleteDocuments(documentIds: string[]) {
  await callBackend((backend) => backend.DeleteDocuments({ documentIds }));
  for (const documentId of documentIds) {
    const unsaved = findUnsaved(documentId);
    if (unsaved) unsavedDocuments.delete(unsaved);
  }
  forgetVisits(documentIds);
}

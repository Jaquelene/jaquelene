import { toasts } from "@jaquelene/ui/toast";
import { linkOptions } from "@tanstack/react-router";
import type { Document } from "#bridge/documents.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend, readBackend } from "#renderer/backend/client.ts";
import { createLiveValue, loadHoldMs } from "#renderer/backend/live-value.ts";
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

function getDocument(id: string) {
  return callBackend((backend) => backend.GetDocument({ id }));
}

function saveDocument(document: Document) {
  return callBackend((backend) => backend.SaveDocument(document));
}

export function documentLink(documentId: string) {
  return linkOptions({ to: "/documents/$documentId", params: { documentId } });
}

interface ShownDocument {
  readonly openDocument: OpenDocument;
  readonly show: (document: Document) => void;
}

const openDocuments = new Map<string, OpenDocument>();
const holdCounts = new Map<OpenDocument, number>();
const shownDocuments = new Set<ShownDocument>();

function forgetIfIdle(openDocument: OpenDocument) {
  if (holdCounts.has(openDocument) || openDocument.saveStatus.get() !== "saved") return;
  const { id } = openDocument.get();
  if (openDocuments.get(id) === openDocument) openDocuments.delete(id);
}

function hold(openDocument: OpenDocument) {
  const { id } = openDocument.get();
  if (!openDocuments.has(id)) openDocuments.set(id, openDocument);
  holdCounts.set(openDocument, (holdCounts.get(openDocument) ?? 0) + 1);
  return () => {
    const count = (holdCounts.get(openDocument) ?? 1) - 1;
    if (count > 0) holdCounts.set(openDocument, count);
    else holdCounts.delete(openDocument);
    forgetIfIdle(openDocument);
  };
}

function holdBriefly(openDocument: OpenDocument) {
  setTimeout(hold(openDocument), loadHoldMs);
}

export function showDocumentChanges(
  openDocument: OpenDocument,
  show: (document: Document) => void,
) {
  const shown = { openDocument, show };
  const release = hold(openDocument);
  shownDocuments.add(shown);
  return () => {
    shownDocuments.delete(shown);
    release();
  };
}

function receiveChange(openDocument: OpenDocument, document: Document) {
  openDocument.receive(document);
  for (const shown of shownDocuments) {
    if (shown.openDocument === openDocument) shown.show(document);
  }
}

function findOpenDocuments() {
  const found = new Set(openDocuments.values());
  for (const { openDocument } of shownDocuments) found.add(openDocument);
  return Array.from(found);
}

export function announceDocumentChange(document: Document) {
  for (const openDocument of findOpenDocuments()) {
    if (openDocument.get().id === document.id) receiveChange(openDocument, document);
  }
}

export async function renameDocument(id: string, name: string) {
  await callBackend((backend) => backend.RenameDocument({ id, name }));
  const open = findOpenDocuments().find((openDocument) => openDocument.get().id === id);
  if (open?.saveStatus.get() === "saved") announceDocumentChange({ ...open.get(), name });
}

export async function refreshOpenDocuments() {
  await Promise.all(
    findOpenDocuments().map(async (openDocument) => {
      if (openDocument.saveStatus.get() !== "saved") return;
      const current = openDocument.get();
      const latest = await getDocument(current.id);
      if (!latest || openDocument.get() !== current) return;
      if (latest.name !== current.name || latest.text !== current.text) {
        receiveChange(openDocument, latest);
      }
    }),
  );
}

function createOpenDocument(
  document: Document,
  save = saveDocument,
  persist?: () => Promise<void>,
) {
  const openDocument: OpenDocument = { ...createAutosavedStore(document, save), persist };
  openDocument.saveStatus.subscribe(() => forgetIfIdle(openDocument));
  return openDocument;
}

export async function loadDocument(id: string) {
  let openDocument = openDocuments.get(id);
  if (!openDocument) {
    const document = await getDocument(id);
    if (!document) return null;
    openDocument = openDocuments.get(id) ?? createOpenDocument(document);
  }
  holdBriefly(openDocument);
  return openDocument;
}

export async function saveDocuments() {
  const unsaved = findOpenDocuments().filter(({ saveStatus }) => saveStatus.get() !== "saved");
  await Promise.all(unsaved.map((document) => document.save()));
  if (unsaved.some(({ saveStatus }) => saveStatus.get() === "failed")) {
    throw new Error("Some documents couldn’t be saved");
  }
}

export function loadDocumentSummaries() {
  return readBackend((backend) => backend.WatchDocuments());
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
  holdBriefly(draft);
  return id;
}

export async function copyDocument(id: string, folder: string | null) {
  const source = await getDocument(id);
  if (!source) throw new Error(`Document ${id} does not exist`);
  const copyId = crypto.randomUUID();
  await callBackend((backend) => backend.CreateDocument({ ...source, id: copyId }));
  if (folder !== null) moveDocuments([copyId], folder);
  return copyId;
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
  for (const documentId of documentIds) openDocuments.delete(documentId);
  forgetVisits(documentIds);
}

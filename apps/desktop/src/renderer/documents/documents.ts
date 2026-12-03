import { toasts } from "@jaquelene/ui/toast";
import { linkOptions } from "@tanstack/react-router";
import { Option, Stream } from "effect";
import type { Document } from "#bridge/documents.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export type OpenDocument = AutosavedStore<Document>;

export const documents = createLiveValue((backend) => backend.WatchDocuments());

export function documentLink(documentId: string) {
  return linkOptions({ to: "/library/documents/$documentId", params: { documentId } });
}

const unsavedDocuments = new Map<string, OpenDocument>();
const changeListeners = new Set<(document: Document) => void>();

export function onDocumentChange(listener: (document: Document) => void) {
  changeListeners.add(listener);
  return () => void changeListeners.delete(listener);
}

export function announceDocumentChange(document: Document) {
  for (const listener of changeListeners) listener(document);
}

function saveDocument(document: Document) {
  return callBackend((backend) => backend.SaveDocument(document));
}

function createOpenDocument(document: Document, save = saveDocument) {
  const openDocument = createAutosavedStore(document, save);
  openDocument.saveStatus.subscribe(() => {
    if (openDocument.saveStatus.get() === "saved") unsavedDocuments.delete(document.id);
    else unsavedDocuments.set(document.id, openDocument);
  });
  return openDocument;
}

export async function loadDocument(id: string, signal?: AbortSignal) {
  const unsaved = unsavedDocuments.get(id);
  if (unsaved) return unsaved;

  const document = await callBackend((backend) => backend.GetDocument({ id }), signal);
  return document && createOpenDocument(document);
}

export async function saveDocuments() {
  const unsaved = Array.from(unsavedDocuments.values());
  await Promise.all(unsaved.map((document) => document.save()));
  if (unsaved.some(({ saveStatus }) => saveStatus.get() === "failed")) {
    throw new Error("Some documents couldn’t be saved");
  }
}

export async function loadDocumentSummaries(signal?: AbortSignal) {
  const list = await callBackend((backend) => Stream.runHead(backend.WatchDocuments()), signal);
  return Option.getOrElse(list, () => []);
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
  let isCreated = false;

  const draft = createOpenDocument({ id, name: "", text: "" }, async (document) => {
    if (isCreated) return saveDocument(document);
    if (document.name.trim() === "" && document.text.trim() === "") return;
    await callBackend((backend) => backend.CreateDocument(document));
    isCreated = true;
    onCreate?.(id);
  });
  unsavedDocuments.set(id, draft);
  return id;
}

export async function deleteDocuments(documentIds: string[]) {
  await callBackend((backend) => backend.DeleteDocuments({ documentIds }));
  for (const documentId of documentIds) unsavedDocuments.delete(documentId);
}

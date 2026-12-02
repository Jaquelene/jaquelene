import { toasts } from "@jaquelene/ui/toast";
import { Option, Stream } from "effect";
import type { Entry } from "#bridge/entries.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export type OpenEntry = AutosavedStore<Entry>;

export const entries = createLiveValue((backend) => backend.WatchEntries());

const unsavedEntries = new Map<string, OpenEntry>();

function saveEntry(entry: Entry) {
  return callBackend((backend) => backend.SaveEntry(entry));
}

function createOpenEntry(entry: Entry, save = saveEntry) {
  const openEntry = createAutosavedStore(entry, save);
  openEntry.saveStatus.subscribe(() => {
    if (openEntry.saveStatus.get() === "saved") unsavedEntries.delete(entry.id);
    else unsavedEntries.set(entry.id, openEntry);
  });
  return openEntry;
}

export async function loadEntry(id: string, signal?: AbortSignal) {
  const unsaved = unsavedEntries.get(id);
  if (unsaved) return unsaved;

  const entry = await callBackend((backend) => backend.GetEntry({ id }), signal);
  return entry && createOpenEntry(entry);
}

export async function saveEntries() {
  const unsaved = Array.from(unsavedEntries.values());
  await Promise.all(unsaved.map((entry) => entry.save()));
  if (unsaved.some(({ saveStatus }) => saveStatus.get() === "failed")) {
    throw new Error("Some entries couldn’t be saved");
  }
}

export async function loadEntrySummaries(signal?: AbortSignal) {
  const list = await callBackend((backend) => Stream.runHead(backend.WatchEntries()), signal);
  return Option.getOrElse(list, () => []);
}

export function createEntry(name: string) {
  const id = crypto.randomUUID();
  callBackend((backend) => backend.CreateEntry({ id, name, text: "" })).catch(() =>
    toasts.add({ title: "Couldn’t create the entry" }),
  );
  return id;
}

export function createDraftEntry(onCreate?: (entryId: string) => void) {
  const id = crypto.randomUUID();
  let isCreated = false;

  const draft = createOpenEntry({ id, name: "", text: "" }, async (entry) => {
    if (isCreated) return saveEntry(entry);
    if (entry.name.trim() === "" && entry.text.trim() === "") return;
    await callBackend((backend) => backend.CreateEntry(entry));
    isCreated = true;
    onCreate?.(id);
  });
  unsavedEntries.set(id, draft);
  return id;
}

export async function deleteEntries(entryIds: string[]) {
  await callBackend((backend) => backend.DeleteEntries({ entryIds }));
  for (const entryId of entryIds) unsavedEntries.delete(entryId);
}

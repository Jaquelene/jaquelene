import { toasts } from "@jaquelene/ui/toast";
import { Option, Stream } from "effect";
import type { Note } from "#bridge/notes.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export type OpenNote = AutosavedStore<Note>;

export const notes = createLiveValue((backend) => backend.WatchNotes());

const unsavedNotes = new Map<string, OpenNote>();

function saveNote(note: Note) {
  return callBackend((backend) => backend.SaveNote(note));
}

function createOpenNote(note: Note, save = saveNote) {
  const openNote = createAutosavedStore(note, save);
  openNote.saveStatus.subscribe(() => {
    if (openNote.saveStatus.get() === "saved") unsavedNotes.delete(note.id);
    else unsavedNotes.set(note.id, openNote);
  });
  return openNote;
}

export async function loadNote(id: string, signal?: AbortSignal) {
  const unsaved = unsavedNotes.get(id);
  if (unsaved) return unsaved;

  const note = await callBackend((backend) => backend.GetNote({ id }), signal);
  return note && createOpenNote(note);
}

export async function saveNotes() {
  const unsaved = Array.from(unsavedNotes.values());
  await Promise.all(unsaved.map((note) => note.save()));
  if (unsaved.some(({ saveStatus }) => saveStatus.get() === "failed")) {
    throw new Error("Some notes couldn’t be saved");
  }
}

export async function loadNoteSummaries(signal?: AbortSignal) {
  const list = await callBackend((backend) => Stream.runHead(backend.WatchNotes()), signal);
  return Option.getOrElse(list, () => []);
}

export function createNote(name: string) {
  const id = crypto.randomUUID();
  callBackend((backend) => backend.CreateNote({ id, name, text: "" })).catch(() =>
    toasts.add({ title: "Couldn’t create the note" }),
  );
  return id;
}

export function createDraftNote(onCreate?: (noteId: string) => void) {
  const id = crypto.randomUUID();
  let isCreated = false;

  const draft = createOpenNote({ id, name: "", text: "" }, async (note) => {
    if (isCreated) return saveNote(note);
    if (note.name.trim() === "" && note.text.trim() === "") return;
    await callBackend((backend) => backend.CreateNote(note));
    isCreated = true;
    onCreate?.(id);
  });
  unsavedNotes.set(id, draft);
  return id;
}

export async function deleteNotes(noteIds: string[]) {
  await callBackend((backend) => backend.DeleteNotes({ noteIds }));
  for (const noteId of noteIds) unsavedNotes.delete(noteId);
}

import { toasts } from "@jaquelene/ui/toast";
import { Option, Stream } from "effect";
import type { Note } from "#bridge/notes.ts";
import { type AutosavedStore, createAutosavedStore } from "#renderer/autosave.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export type OpenNote = AutosavedStore<Note>;

export const notes = createLiveValue((backend) => backend.WatchNotes());

const unsavedNotes = new Map<string, OpenNote>();

function createOpenNote(note: Note) {
  const openNote = createAutosavedStore(note, (latest) =>
    callBackend((backend) => backend.SaveNote(latest)),
  );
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

export async function loadLatestNote(signal: AbortSignal) {
  const list = await callBackend((backend) => Stream.runHead(backend.WatchNotes()), signal);
  return Option.getOrUndefined(list)?.at(0);
}

export function createNote(name: string) {
  const id = crypto.randomUUID();
  const saved = callBackend((backend) => backend.CreateNote({ id, name })).then(
    () => true,
    () => {
      toasts.add({ title: "Couldn’t create the note" });
      return false;
    },
  );
  return { id, saved };
}

export async function deleteNotes(noteIds: string[]) {
  await callBackend((backend) => backend.DeleteNotes({ noteIds }));
  for (const noteId of noteIds) unsavedNotes.delete(noteId);
}

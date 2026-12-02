import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const NoteSummary = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
});
export type NoteSummary = typeof NoteSummary.Type;

export const Note = Schema.Struct({
  ...NoteSummary.fields,
  text: Schema.String,
});
export type Note = typeof Note.Type;

export const defaultNoteName = "Untitled";

export function getNoteName({ name }: NoteSummary) {
  return name.trim() || defaultNoteName;
}

export const noteUrlPrefix = "note:";
const linkText = String.raw`(?:\\.|[^\\[\]])*`;
const noteLink = new RegExp(
  String.raw`\[(${linkText}(?:\[${linkText}\]${linkText})*)\]\(${noteUrlPrefix}([^()\s]+)\)`,
  "g",
);

export function getNoteUrl(id: string) {
  return noteUrlPrefix + id;
}

export function findNoteId(url: string) {
  return url.startsWith(noteUrlPrefix) ? url.slice(noteUrlPrefix.length) : undefined;
}

export function findLinkedNoteIds(text: string) {
  return Array.from(text.matchAll(noteLink), ([, , id]) => id);
}

export function createNoteLinkReplacer(notes: readonly NoteSummary[]) {
  const names = new Map<string, string>();
  for (const note of notes) {
    if (!names.has(note.id)) names.set(note.id, getNoteName(note));
  }
  return (text: string) =>
    text.replace(
      noteLink,
      (_link, label: string, id: string) => names.get(id) ?? label.replace(/\\(.)/g, "$1"),
    );
}

const NoteTargets = { noteIds: Schema.Array(Schema.String) };

export class NoteRpcs extends RpcGroup.make(
  Rpc.make("WatchNotes", { success: Schema.Array(NoteSummary), stream: true }),
  Rpc.make("GetNote", { payload: { id: Schema.String }, success: Schema.NullOr(Note) }),
  Rpc.make("CreateNote", { payload: Note.fields }),
  Rpc.make("SaveNote", { payload: Note.fields }),
  Rpc.make("CountLinkingNotes", { payload: NoteTargets, success: Schema.Number }),
  Rpc.make("DeleteNotes", { payload: NoteTargets }),
) {}

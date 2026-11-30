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

export const NoteExcerpt = Schema.Struct({
  id: Schema.String,
  excerpt: Schema.String,
});
export type NoteExcerpt = typeof NoteExcerpt.Type;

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

export function replaceNoteLinks(text: string, notes: readonly NoteSummary[]) {
  return text.replace(noteLink, (_link, label: string, id: string) => {
    const note = notes.find((candidate) => candidate.id === id);
    return note ? getNoteName(note) : label.replace(/\\(.)/g, "$1");
  });
}

const NoteTargets = { noteIds: Schema.Array(Schema.String) };

export class NoteRpcs extends RpcGroup.make(
  Rpc.make("WatchNotes", { success: Schema.Array(NoteSummary), stream: true }),
  Rpc.make("GetNote", { payload: { id: Schema.String }, success: Schema.NullOr(Note) }),
  Rpc.make("GetNoteExcerpts", { success: Schema.Array(NoteExcerpt) }),
  Rpc.make("CreateNote", { payload: NoteSummary.fields }),
  Rpc.make("SaveNote", { payload: Note.fields }),
  Rpc.make("CountLinkingNotes", { payload: NoteTargets, success: Schema.Number }),
  Rpc.make("DeleteNotes", { payload: NoteTargets }),
) {}

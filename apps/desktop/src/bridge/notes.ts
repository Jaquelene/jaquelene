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

const NoteTarget = { id: Schema.String };

export class NoteRpcs extends RpcGroup.make(
  Rpc.make("WatchNotes", { success: Schema.Array(NoteSummary), stream: true }),
  Rpc.make("GetNote", { payload: NoteTarget, success: Schema.NullOr(Note) }),
  Rpc.make("CreateNote", { success: Schema.String }),
  Rpc.make("SaveNote", { payload: Note.fields }),
  Rpc.make("DeleteNote", { payload: NoteTarget }),
) {}

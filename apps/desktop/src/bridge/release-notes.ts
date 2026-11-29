import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const ReleaseNotes = Schema.Struct({
  from: Schema.String,
  to: Schema.String,
  features: Schema.Array(Schema.String),
  fixes: Schema.Array(Schema.String),
});
export type ReleaseNotes = typeof ReleaseNotes.Type;

export class ReleaseNotesRpcs extends RpcGroup.make(
  Rpc.make("GetReleaseNotes", {
    payload: { from: Schema.String, to: Schema.String },
    success: Schema.NullOr(ReleaseNotes),
  }),
) {}

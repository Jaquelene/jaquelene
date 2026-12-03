import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const Narrator = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  instructions: Schema.String,
});
export type Narrator = typeof Narrator.Type;

export class NarratorRpcs extends RpcGroup.make(
  Rpc.make("WatchNarrators", { success: Schema.Array(Narrator), stream: true }),
  Rpc.make("SaveNarrator", { payload: Narrator.fields }),
  Rpc.make("DeleteNarrator", { payload: { id: Schema.String } }),
) {}

import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export class BackendRpcs extends RpcGroup.make(Rpc.make("Greet", { success: Schema.String })) {}

import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";

export class BackendRpcs extends RpcGroup.make(Rpc.make("Greet", { success: Schema.String })).merge(
  OpenRouterRpcs,
) {}

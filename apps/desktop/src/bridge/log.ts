import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export class LogRpcs extends RpcGroup.make(
  Rpc.make("LogError", { payload: { message: Schema.String } }),
) {}

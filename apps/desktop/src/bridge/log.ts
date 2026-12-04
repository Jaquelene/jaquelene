import { Schema } from "effect";
import { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";

export const loggedCrashName = "LoggedCrash";

export class LogCrashes extends RpcMiddleware.Service<LogCrashes>()(
  "@jaquelene/desktop/LogCrashes",
) {}

export class LogRpcs extends RpcGroup.make(
  Rpc.make("LogError", { payload: { message: Schema.String } }),
) {}

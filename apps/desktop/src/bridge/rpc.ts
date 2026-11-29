import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Updates } from "#bridge/updates.ts";

export class BackendRpcs extends RpcGroup.make(
  Rpc.make("Greet", { success: Schema.String }),
  Rpc.make("WatchUpdates", { success: Updates, stream: true }),
  Rpc.make("CheckForUpdates"),
  Rpc.make("DownloadUpdate"),
  Rpc.make("InstallUpdate"),
) {}

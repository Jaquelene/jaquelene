import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { UpdaterState } from "#bridge/updater.ts";

export class BackendRpcs extends RpcGroup.make(
  Rpc.make("Greet", { success: Schema.String }),
  Rpc.make("WatchUpdater", { success: UpdaterState, stream: true }),
  Rpc.make("CheckForUpdates"),
  Rpc.make("DownloadUpdate"),
  Rpc.make("InstallUpdate"),
) {}

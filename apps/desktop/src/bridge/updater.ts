import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

const release = { version: Schema.String };

export const UpdateStatus = Schema.TaggedUnion({
  Disabled: {},
  UpToDate: {},
  Checking: {},
  CheckFailed: {},
  Available: release,
  Downloading: { ...release, progress: Schema.Number },
  DownloadFailed: release,
  Preparing: release,
  Ready: release,
  InstallFailed: release,
});
export type UpdateStatus = typeof UpdateStatus.Type;

export const UpdaterState = Schema.Struct({
  installedVersion: Schema.String,
  status: UpdateStatus,
});
export type UpdaterState = typeof UpdaterState.Type;

export class UpdaterRpcs extends RpcGroup.make(
  Rpc.make("WatchUpdater", { success: UpdaterState, stream: true }),
  Rpc.make("CheckForUpdates"),
  Rpc.make("DownloadUpdate"),
  Rpc.make("InstallUpdate"),
) {}

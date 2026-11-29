import { Schema } from "effect";

const release = { version: Schema.String };

export const UpdateStatus = Schema.TaggedUnion({
  Disabled: {},
  UpToDate: {},
  Checking: {},
  CheckFailed: {},
  Available: release,
  Downloading: { ...release, progress: Schema.Number },
  DownloadFailed: release,
  Ready: release,
  InstallFailed: release,
});
export type UpdateStatus = typeof UpdateStatus.Type;

export const Updates = Schema.Struct({
  installedVersion: Schema.String,
  status: UpdateStatus,
});

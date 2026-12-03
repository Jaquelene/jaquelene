import type { UpdateStatus } from "#bridge/updater.ts";

interface StatusDescription {
  color: string;
  label: string;
}

export const formatVersion = (version: string) => `v${version}`;

export function describeStatus(status: UpdateStatus): StatusDescription {
  switch (status._tag) {
    case "Disabled":
      return { color: "text-muted", label: "Development build" };
    case "UpToDate":
      return { color: "text-muted", label: "Up to date" };
    case "Checking":
      return { color: "text-muted", label: "Checking…" };
    case "CheckFailed":
      return { color: "text-danger", label: "Couldn’t check" };
    case "Available":
      return { color: "text-accent", label: `${formatVersion(status.version)} available` };
    case "Downloading":
      return { color: "text-accent", label: `Downloading ${formatVersion(status.version)}` };
    case "DownloadFailed":
      return { color: "text-danger", label: "Download failed" };
    case "Preparing":
      return { color: "text-accent", label: `Preparing ${formatVersion(status.version)}` };
    case "Ready":
      return { color: "text-accent", label: "Ready to restart" };
    case "InstallFailed":
      return { color: "text-danger", label: "Install failed" };
  }
}

import type { UpdateStatus } from "#bridge/updater.ts";
import { formatVersion } from "#renderer/updater/version.ts";

interface StatusDescription {
  color: string;
  label: string;
}

export function describeStatus(status: UpdateStatus): StatusDescription {
  switch (status._tag) {
    case "Disabled":
      return { color: "text-muted", label: "Development build" };
    case "UpToDate":
      return { color: "text-success", label: "Up to date" };
    case "Checking":
      return { color: "text-muted", label: "Checking…" };
    case "CheckFailed":
      return { color: "text-danger", label: "Couldn’t check" };
    case "Available":
      return { color: "text-foreground", label: `${formatVersion(status.version)} available` };
    case "Downloading":
      return { color: "text-foreground", label: `Downloading ${formatVersion(status.version)}` };
    case "DownloadFailed":
      return { color: "text-danger", label: "Download failed" };
    case "Preparing":
      return { color: "text-foreground", label: `Preparing ${formatVersion(status.version)}` };
    case "Ready":
      return { color: "text-foreground", label: "Ready to restart" };
    case "InstallFailed":
      return { color: "text-danger", label: "Install failed" };
  }
}

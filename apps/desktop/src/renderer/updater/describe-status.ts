import type { StatusTone } from "@jaquelene/ui/status-pill";
import type { UpdateStatus } from "#bridge/updater.ts";

interface StatusDescription {
  tone: StatusTone;
  label: string;
}

export function describeStatus(status: UpdateStatus): StatusDescription {
  switch (status._tag) {
    case "Disabled":
      return { tone: "neutral", label: "Development build" };
    case "UpToDate":
      return { tone: "success", label: "Up to date" };
    case "Checking":
      return { tone: "neutral", label: "Checking…" };
    case "CheckFailed":
      return { tone: "danger", label: "Couldn’t check" };
    case "Available":
      return { tone: "accent", label: `${status.version} available` };
    case "Downloading":
      return { tone: "accent", label: `Downloading ${status.version}` };
    case "DownloadFailed":
      return { tone: "danger", label: "Download failed" };
    case "Preparing":
      return { tone: "accent", label: `Preparing ${status.version}` };
    case "Ready":
      return { tone: "accent", label: "Ready to restart" };
    case "InstallFailed":
      return { tone: "danger", label: "Install failed" };
  }
}

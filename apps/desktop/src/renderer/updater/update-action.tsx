import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { useState } from "react";
import { UpdateStatus } from "#bridge/updater.ts";
import { callBackend } from "#renderer/backend/client.ts";

const isCheckable = UpdateStatus.isAnyOf(["UpToDate", "Checking", "CheckFailed"]);

const check = () => callBackend((backend) => backend.CheckForUpdates());
const download = () => callBackend((backend) => backend.DownloadUpdate());
const install = () => callBackend((backend) => backend.InstallUpdate());

interface Action {
  label: string;
  run?: () => Promise<void>;
}

function getAction(status: UpdateStatus): Action | undefined {
  switch (status._tag) {
    case "Disabled":
      return undefined;
    case "UpToDate":
    case "CheckFailed":
      return { label: "Check for updates", run: check };
    case "Checking":
      return { label: "Check for updates" };
    case "Available":
      return { label: "Download update", run: download };
    case "Downloading":
      return { label: `Downloading… ${Math.round(status.progress * 100)}%` };
    case "Preparing":
      return { label: "Preparing…" };
    case "Ready":
      return { label: "Restart to update", run: install };
    case "DownloadFailed":
    case "InstallFailed":
      return { label: "Try again", run: download };
  }
}

function useSpin(active: boolean) {
  const [spinning, setSpinning] = useState(active);
  if (active && !spinning) setSpinning(true);
  const settle = () => {
    if (!active) setSpinning(false);
  };
  return [spinning, settle] as const;
}

export function UpdateAction({ status }: { status: UpdateStatus }) {
  const action = getAction(status);
  const [spinning, settle] = useSpin(status._tag === "Checking");
  if (!action) return null;

  return (
    <Button
      disabled={!action.run}
      focusableWhenDisabled
      onClick={action.run}
      className="tabular-nums"
    >
      {isCheckable(status) && (
        <HugeiconsIcon
          icon={RefreshDotIcon}
          className={spinning ? "motion-safe:animate-spin" : undefined}
          onAnimationIteration={settle}
        />
      )}
      {action.label}
    </Button>
  );
}

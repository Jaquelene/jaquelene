import { Button } from "@jaquelene/ui/button";
import { UpdateStatus } from "#bridge/updater.ts";
import { callBackend } from "#renderer/backend/client.ts";

interface Action {
  label: string;
  run?: () => Promise<void>;
}

const check = () => callBackend((backend) => backend.CheckForUpdates());
const download = () => callBackend((backend) => backend.DownloadUpdate());
const install = () => callBackend((backend) => backend.InstallUpdate());

function getAction(status: UpdateStatus): Action | undefined {
  return UpdateStatus.match(status, {
    Disabled: () => undefined,
    UpToDate: () => ({ label: "Check for updates", run: check }),
    Checking: () => ({ label: "Check for updates" }),
    CheckFailed: () => ({ label: "Try again", run: check }),
    Available: () => ({ label: "Download update", run: download }),
    Downloading: () => ({ label: "Downloading…" }),
    DownloadFailed: () => ({ label: "Try again", run: download }),
    Preparing: () => ({ label: "Preparing…" }),
    Ready: () => ({ label: "Restart to update", run: install }),
    InstallFailed: () => ({ label: "Try again", run: download }),
  });
}

export function UpdateAction({ status }: { status: UpdateStatus }) {
  const action = getAction(status);
  if (!action) return null;

  return (
    <Button disabled={!action.run} focusableWhenDisabled onClick={() => void action.run?.()}>
      {action.label}
    </Button>
  );
}

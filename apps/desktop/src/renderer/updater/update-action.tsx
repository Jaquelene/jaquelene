import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { UpdateStatus } from "#bridge/updater.ts";
import { callBackend } from "#renderer/backend/client.ts";

const check = () => callBackend((backend) => backend.CheckForUpdates());
const download = () => callBackend((backend) => backend.DownloadUpdate());
const install = () => callBackend((backend) => backend.InstallUpdate());

function CheckButton({ checking = false }: { checking?: boolean }) {
  return (
    <Button variant="secondary" disabled={checking} focusableWhenDisabled onClick={check}>
      <HugeiconsIcon icon={RefreshDotIcon} className={checking ? "animate-spin" : undefined} />
      Check for updates
    </Button>
  );
}

function RetryButton() {
  return (
    <Button variant="secondary" onClick={download}>
      Try again
    </Button>
  );
}

function PendingButton({ label }: { label: string }) {
  return (
    <Button disabled focusableWhenDisabled className="tabular-nums">
      {label}
    </Button>
  );
}

export function UpdateAction({ status }: { status: UpdateStatus }) {
  return UpdateStatus.match(status, {
    Disabled: () => null,
    UpToDate: () => <CheckButton />,
    Checking: () => <CheckButton checking />,
    CheckFailed: () => <CheckButton />,
    Available: () => <Button onClick={download}>Download update</Button>,
    Downloading: ({ progress }) => (
      <PendingButton label={`Downloading… ${Math.round(progress * 100)}%`} />
    ),
    DownloadFailed: () => <RetryButton />,
    Preparing: () => <PendingButton label="Preparing…" />,
    Ready: () => <Button onClick={install}>Restart to update</Button>,
    InstallFailed: () => <RetryButton />,
  });
}

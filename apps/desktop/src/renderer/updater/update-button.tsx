import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Popover } from "@jaquelene/ui/popover";
import { ProgressRing } from "@jaquelene/ui/progress-ring";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { UpdateStatus } from "#bridge/updater.ts";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { updater } from "#renderer/updater/updater.ts";

const hasFailed = UpdateStatus.isAnyOf(["DownloadFailed", "InstallFailed"]);

export function UpdateButton() {
  const status = useLiveValue(updater)?.status;
  if (!status || !("version" in status)) return null;

  const description = describeStatus(status);
  const color = hasFailed(status)
    ? "text-danger hover:text-danger"
    : "text-accent hover:text-accent";

  return (
    <Popover.Root>
      <div className="relative">
        <Tooltip.Root>
          <Tooltip.Trigger
            render={
              <Popover.Trigger render={<IconButton aria-label={description} className={color} />} />
            }
          >
            <HugeiconsIcon icon={RefreshDotIcon} />
          </Tooltip.Trigger>
          <Tooltip.Content>{description}</Tooltip.Content>
        </Tooltip.Root>
        {status._tag === "Downloading" && (
          <ProgressRing
            aria-label={description}
            value={status.progress}
            className="pointer-events-none absolute inset-0 size-full text-accent"
          />
        )}
        {status._tag === "Ready" && (
          <span className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />
        )}
      </div>
      <Popover.Content side="top" align="end" className="w-60">
        <Popover.Title className="tabular-nums">{description}</Popover.Title>
        <UpdateAction status={status} />
      </Popover.Content>
    </Popover.Root>
  );
}

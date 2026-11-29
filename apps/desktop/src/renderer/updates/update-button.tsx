import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Popover } from "@jaquelene/ui/popover";
import { ProgressRing } from "@jaquelene/ui/progress-ring";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { UpdateStatus } from "#bridge/updates.ts";
import { describeStatus } from "#renderer/updates/describe-status.ts";
import { UpdateAction } from "#renderer/updates/update-action.tsx";
import { useUpdates } from "#renderer/updates/use-updates.ts";

const hasFailed = UpdateStatus.isAnyOf(["DownloadFailed", "InstallFailed"]);

export function UpdateButton() {
  const status = useUpdates()?.status;
  if (!status || !("version" in status)) return null;

  const description = describeStatus(status);
  const color = hasFailed(status)
    ? "text-danger hover:text-danger"
    : "text-accent hover:text-accent";

  return (
    <Popover.Root>
      <Tooltip.Root>
        <Tooltip.Trigger
          render={
            <Popover.Trigger
              render={<IconButton aria-label={description} className={`relative ${color}`} />}
            />
          }
        >
          <HugeiconsIcon icon={RefreshDotIcon} />
          {status._tag === "Downloading" && (
            <ProgressRing
              aria-label={description}
              value={status.progress}
              className="absolute inset-0 size-full!"
            />
          )}
          {status._tag === "Ready" && (
            <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />
          )}
        </Tooltip.Trigger>
        <Tooltip.Content>{description}</Tooltip.Content>
      </Tooltip.Root>
      <Popover.Content side="top" align="end" className="w-60">
        <Popover.Title className="tabular-nums">{description}</Popover.Title>
        <UpdateAction status={status} />
      </Popover.Content>
    </Popover.Root>
  );
}

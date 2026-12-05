import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Popover } from "@jaquelene/ui/popover";
import { ProgressRing } from "@jaquelene/ui/progress-ring";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { UpdateStatus } from "#bridge/updater.ts";
import { useStore } from "#renderer/store.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { useReleaseNotes } from "#renderer/updater/release-notes.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { updater } from "#renderer/updater/updater.ts";
import { formatVersion } from "#renderer/updater/version.ts";
import { WhatsNew } from "#renderer/updater/whats-new.tsx";

const hasFailed = UpdateStatus.isAnyOf(["DownloadFailed", "InstallFailed"]);

export function UpdateButton() {
  const state = useStore(updater);
  if (!state || !("version" in state.status)) return null;

  return <UpdatePopover installedVersion={state.installedVersion} status={state.status} />;
}

interface UpdatePopoverProps {
  installedVersion: string;
  status: Extract<UpdateStatus, { version: string }>;
}

function UpdatePopover({ installedVersion, status }: UpdatePopoverProps) {
  const notes = useReleaseNotes(installedVersion, status.version);
  const { label } = describeStatus(status);
  const failed = hasFailed(status);

  return (
    <Popover.Root>
      <div className="relative">
        <Tooltip.Root>
          <Tooltip.Trigger
            render={
              <Popover.Trigger
                render={
                  <IconButton
                    aria-label={label}
                    className={failed ? "text-danger engaged:text-danger" : undefined}
                  />
                }
              />
            }
          >
            <HugeiconsIcon icon={RefreshDotIcon} />
          </Tooltip.Trigger>
          <Tooltip.Content side="right">{label}</Tooltip.Content>
        </Tooltip.Root>
        {status._tag === "Downloading" && (
          <ProgressRing
            aria-label={label}
            value={status.progress}
            className="pointer-events-none absolute inset-0 size-full"
          />
        )}
        {status._tag === "Ready" && (
          <span className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />
        )}
      </div>
      <Popover.Content
        side="right"
        align="end"
        aria-label={`Jaquelene ${formatVersion(status.version)}`}
        className="max-h-[min(28rem,var(--available-height))] w-80 grid-rows-[minmax(0,1fr)_auto]"
      >
        {notes && (
          <ScrollArea className="-mx-4" contentClassName="px-4">
            <WhatsNew notes={notes} />
          </ScrollArea>
        )}
        <div className="flex items-center justify-between gap-3">
          <p className={failed ? "text-danger" : "text-muted"}>{(failed || !notes) && label}</p>
          <UpdateAction status={status} />
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

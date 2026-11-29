import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Popover } from "@jaquelene/ui/popover";
import { ProgressRing } from "@jaquelene/ui/progress-ring";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { UpdateStatus } from "#bridge/updater.ts";
import { useStore } from "#renderer/store.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { updater } from "#renderer/updater/updater.ts";
import { useReleaseNotes } from "#renderer/updater/release-notes.ts";
import { WhatsNew } from "#renderer/updater/whats-new.tsx";

const featureLimit = 5;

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
  const [open, setOpen] = useState(false);
  const notes = useReleaseNotes(installedVersion, status.version);
  const { label } = describeStatus(status);
  const failed = hasFailed(status);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Tooltip.Root>
          <Tooltip.Trigger
            render={
              <Popover.Trigger
                render={
                  <IconButton
                    aria-label={label}
                    className={
                      failed ? "text-danger hover:text-danger" : "text-accent hover:text-accent"
                    }
                  />
                }
              />
            }
          >
            <HugeiconsIcon icon={RefreshDotIcon} />
          </Tooltip.Trigger>
          <Tooltip.Content>{label}</Tooltip.Content>
        </Tooltip.Root>
        {status._tag === "Downloading" && (
          <ProgressRing
            aria-label={label}
            value={status.progress}
            className="pointer-events-none absolute inset-0 size-full text-accent"
          />
        )}
        {status._tag === "Ready" && (
          <span className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />
        )}
      </div>
      <Popover.Content
        side="top"
        align="end"
        aria-label={`Jaquelene ${status.version}`}
        className="max-h-[min(28rem,var(--available-height))] w-80 grid-rows-[minmax(0,1fr)_auto]"
      >
        {notes && (
          <div className="-mx-3 overflow-y-auto px-3">
            <WhatsNew
              notes={notes}
              featureLimit={featureLimit}
              seeAll={
                <Link
                  to="/settings/updates"
                  onClick={() => setOpen(false)}
                  className="w-fit text-accent hover:underline"
                >
                  See all
                </Link>
              }
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <p className={failed ? "text-danger" : "text-muted"}>{(failed || !notes) && label}</p>
          <UpdateAction status={status} />
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

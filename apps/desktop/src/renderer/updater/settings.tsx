import { Item } from "@jaquelene/ui/item";
import { StatusPill } from "@jaquelene/ui/status-pill";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { usePreference } from "#renderer/preferences/preference.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { previousVersion } from "#renderer/updater/installed-update.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { updater } from "#renderer/updater/updater.ts";
import { useReleaseNotes } from "#renderer/updater/use-release-notes.ts";
import { WhatsNew } from "#renderer/updater/whats-new.tsx";

export function UpdaterSettings() {
  const state = useLiveValue(updater);
  const [previous] = usePreference(previousVersion);
  if (!state) return null;

  const { installedVersion, status } = state;
  const { tone, label } = describeStatus(status);

  return (
    <div className="grid gap-4">
      <Item.Group>
        <Item.Root>
          <Item.Content className="gap-1.5">
            <div className="text-base font-medium">Jaquelene</div>
            <div className="flex items-center gap-2">
              {status._tag !== "Disabled" && (
                <span className="text-muted tabular-nums">{installedVersion}</span>
              )}
              <StatusPill tone={tone} pulse={status._tag === "Checking"}>
                {label}
              </StatusPill>
            </div>
          </Item.Content>
          <Item.Control>
            <UpdateAction status={status} />
          </Item.Control>
        </Item.Root>
      </Item.Group>
      {"version" in status && <ReleaseNotesGroup from={installedVersion} to={status.version} />}
      {status._tag !== "Disabled" && (
        <ReleaseNotesGroup from={previous} to={installedVersion} installed />
      )}
    </div>
  );
}

interface ReleaseNotesGroupProps {
  from: string;
  to: string;
  installed?: boolean;
}

function ReleaseNotesGroup({ from, to, installed }: ReleaseNotesGroupProps) {
  const notes = useReleaseNotes(from, to);
  if (!notes) return null;

  return (
    <Item.Group className="py-4">
      <WhatsNew notes={notes} installed={installed} />
    </Item.Group>
  );
}

import { Item } from "@jaquelene/ui/item";
import { useStore } from "#renderer/store.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { useReleaseNotes } from "#renderer/updater/release-notes.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { previousVersion } from "#renderer/updater/update-announcement.ts";
import { updater } from "#renderer/updater/updater.ts";
import { formatVersion } from "#renderer/updater/version.ts";
import { WhatsNew } from "#renderer/updater/whats-new.tsx";

export function UpdaterSettings() {
  const state = useStore(updater);
  const previous = useStore(previousVersion);
  if (!state) return null;

  const { installedVersion, status } = state;
  const { color, label } = describeStatus(status);

  return (
    <Item.Sections>
      <Item.Group>
        <Item.Root>
          <Item.Content>
            <Item.Title className="flex items-baseline gap-2">
              Jaquelene
              {status._tag !== "Disabled" && (
                <span className="font-normal text-muted tabular-nums select-text">
                  {formatVersion(installedVersion)}
                </span>
              )}
            </Item.Title>
            <Item.Description>
              <span className={color}>{label}</span>
            </Item.Description>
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
    </Item.Sections>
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
    <Item.Group>
      <Item.Body>
        <WhatsNew notes={notes} installed={installed} />
      </Item.Body>
    </Item.Group>
  );
}

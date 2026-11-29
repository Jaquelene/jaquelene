import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { DiskPlace, DiskTrace } from "#bridge/disk.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { Size } from "#renderer/disk/size.tsx";

const placeLabels: Record<DiskPlace, string> = {
  appData: "App data",
  caches: "Caches",
  crashReports: "Crash reports",
  logs: "Logs",
  networkData: "Network data",
  preferences: "Preferences",
  temporaryFiles: "Temporary files",
  updateFiles: "Update files",
  windowState: "Window state",
};

function mergeByPath(traces: readonly DiskTrace[]) {
  const locations = new Map<string, DiskTrace>();
  for (const trace of traces) {
    const bytes = trace.bytes + (locations.get(trace.path)?.bytes ?? 0);
    locations.set(trace.path, { ...trace, bytes });
  }
  return [...locations.values()].sort((a, b) => b.bytes - a.bytes);
}

export function DiskLocations({ traces }: { traces: readonly DiskTrace[] }) {
  return (
    <Item.Section>
      <Item.SectionTitle>Locations</Item.SectionTitle>
      <Item.Group>
        {mergeByPath(traces).map(({ place, path, displayPath, bytes }) => (
          <Item.Root key={path}>
            <Item.Content>
              <div>{placeLabels[place]}</div>
              <Item.Description className="wrap-anywhere select-text">
                {displayPath}
              </Item.Description>
            </Item.Content>
            <Item.Control>
              <Size bytes={bytes} />
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <IconButton
                      aria-label={`Show ${displayPath} in Finder`}
                      onClick={() => callBackend((backend) => backend.ShowInFinder({ path }))}
                    />
                  }
                >
                  <HugeiconsIcon icon={FolderOpenIcon} />
                </Tooltip.Trigger>
                <Tooltip.Content>Show in Finder</Tooltip.Content>
              </Tooltip.Root>
            </Item.Control>
          </Item.Root>
        ))}
      </Item.Group>
    </Item.Section>
  );
}

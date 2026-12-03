import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { byPlatform } from "@jaquelene/ui/platform";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { DiskTracePlace, DiskTrace } from "#bridge/disk.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";

const fileManager = byPlatform({
  mac: "Finder",
  windows: "File Explorer",
  linux: "your file manager",
});

const placeLabels: Record<DiskTracePlace, string> = {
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
  const locations = new Map<string, Omit<DiskTrace, "kind">>();
  for (const trace of traces) {
    const bytes = trace.bytes + (locations.get(trace.path)?.bytes ?? 0);
    locations.set(trace.path, { ...trace, bytes });
  }
  return [...locations.values()].sort((a, b) => b.bytes - a.bytes);
}

function LocationPath({ path }: { path: string }) {
  const nameStart = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<Item.Description className="flex min-w-0" />}>
        <span className="truncate">{path.slice(0, nameStart)}</span>
        <span className="max-w-full shrink-0 truncate">{path.slice(nameStart)}</span>
      </Tooltip.Trigger>
      <Tooltip.Content className="max-w-(--available-width) wrap-anywhere">{path}</Tooltip.Content>
    </Tooltip.Root>
  );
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
              <LocationPath path={displayPath} />
            </Item.Content>
            <Item.Control>
              <span className="text-muted tabular-nums">{formatBytes(bytes)}</span>
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <IconButton
                      aria-label={`Show ${displayPath} in ${fileManager}`}
                      onClick={() => callBackend((backend) => backend.ShowDiskTrace({ path }))}
                    />
                  }
                >
                  <HugeiconsIcon icon={FolderOpenIcon} />
                </Tooltip.Trigger>
                <Tooltip.Content>Show in {fileManager}</Tooltip.Content>
              </Tooltip.Root>
            </Item.Control>
          </Item.Root>
        ))}
      </Item.Group>
    </Item.Section>
  );
}

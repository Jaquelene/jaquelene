import { Item } from "@jaquelene/ui/item";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { DiskLoading } from "#renderer/disk/loading.tsx";
import { DiskLocations } from "#renderer/disk/locations.tsx";
import { DiskUsage } from "#renderer/disk/usage.tsx";
import { useStore } from "#renderer/store.ts";

const diskTraces = createLiveValue((backend) => backend.WatchDiskTraces());

export function DiskSettings() {
  const traces = useStore(diskTraces);
  if (traces === undefined) return <DiskLoading />;
  if (traces === null) {
    return (
      <Item.Group>
        <Item.Root className="text-danger">Couldn’t measure disk usage.</Item.Root>
      </Item.Group>
    );
  }

  return (
    <Item.Sections>
      <DiskUsage traces={traces} />
      <DiskLocations traces={traces} />
    </Item.Sections>
  );
}

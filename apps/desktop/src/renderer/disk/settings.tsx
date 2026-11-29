import { Item } from "@jaquelene/ui/item";
import { diskTraces } from "#renderer/disk/disk-traces.ts";
import { DiskLocations } from "#renderer/disk/locations.tsx";
import { DiskUsage } from "#renderer/disk/usage.tsx";
import { useStore } from "#renderer/store.ts";

export function DiskSettings() {
  const traces = useStore(diskTraces);
  if (traces === undefined) return null;
  if (traces === null) {
    return (
      <Item.Group>
        <Item.Root className="text-danger">Couldn’t measure disk usage.</Item.Root>
      </Item.Group>
    );
  }

  return (
    <div className="grid gap-6">
      <DiskUsage traces={traces} />
      <DiskLocations traces={traces} />
    </div>
  );
}

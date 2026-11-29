import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { diskTraces } from "#renderer/disk/disk-traces.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";
import { useStore } from "#renderer/store.ts";

const kindDetails: Record<DiskTraceKind, { label: string; description: string; color: string }> = {
  app: { label: "App", description: "The installed app", color: "bg-series-1" },
  chats: { label: "Chats", description: "Your saved chats", color: "bg-series-2" },
  updates: {
    label: "Updates",
    description: "Update downloads and installation files",
    color: "bg-series-3",
  },
  other: {
    label: "Other",
    description: "Settings, saved API key, caches, logs and crash reports",
    color: "bg-track",
  },
};

function sumBytesBy<Key extends "kind" | "location">(traces: readonly DiskTrace[], key: Key) {
  const totals = new Map<DiskTrace[Key], number>();
  for (const trace of traces) {
    totals.set(trace[key], (totals.get(trace[key]) ?? 0) + trace.bytes);
  }
  return totals;
}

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

  const total = traces.reduce((sum, { bytes }) => sum + bytes, 0);
  const bytesByKind = sumBytesBy(traces, "kind");
  const usage = DiskTraceKind.literals.map((kind) => ({
    kind,
    ...kindDetails[kind],
    bytes: bytesByKind.get(kind) ?? 0,
  }));
  const locations = [...sumBytesBy(traces, "location")].sort(([, a], [, b]) => b - a);

  return (
    <div className="grid gap-6">
      <Item.Group>
        <div className="grid gap-2 py-4">
          <div className="flex justify-between gap-6">
            <span>Used by Jaquelene</span>
            <span className="tabular-nums">{formatBytes(total)}</span>
          </div>
          <div aria-hidden className="flex gap-0.5 overflow-hidden rounded-full">
            {usage
              .filter(({ bytes }) => bytes > 0)
              .map(({ kind, label, color, bytes }) => (
                <Tooltip.Root key={kind}>
                  <Tooltip.Trigger
                    render={<div className={`h-2 min-w-1 ${color}`} style={{ flexGrow: bytes }} />}
                  />
                  <Tooltip.Content>
                    {label} · {formatBytes(bytes)}
                  </Tooltip.Content>
                </Tooltip.Root>
              ))}
          </div>
        </div>
        {usage.map(({ kind, label, description, color, bytes }) => (
          <Item.Root key={kind}>
            <div className="flex min-w-0 gap-3">
              <span className={`mt-1.25 size-2.5 shrink-0 rounded-full ${color}`} />
              <Item.Content>
                <div>{label}</div>
                <Item.Description>{description}</Item.Description>
              </Item.Content>
            </div>
            <Item.Control className="text-muted tabular-nums">{formatBytes(bytes)}</Item.Control>
          </Item.Root>
        ))}
      </Item.Group>
      <Item.Section>
        <Item.SectionTitle>Locations</Item.SectionTitle>
        <Item.Group>
          {locations.map(([location, bytes]) => (
            <Item.Root key={location} className="min-h-0">
              <span className="min-w-0 wrap-anywhere select-text">{location}</span>
              <Item.Control className="text-muted tabular-nums">{formatBytes(bytes)}</Item.Control>
            </Item.Root>
          ))}
        </Item.Group>
      </Item.Section>
    </div>
  );
}

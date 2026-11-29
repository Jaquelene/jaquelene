import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { DiskTrace } from "#bridge/disk.ts";
import { diskTraces } from "#renderer/disk/disk-traces.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";
import { useStore } from "#renderer/store.ts";

const parts = [
  { kind: "app", label: "App", description: "Jaquelene itself", color: "bg-series-1" },
  { kind: "chats", label: "Chats", description: "Your conversations", color: "bg-series-2" },
  {
    kind: "updates",
    label: "Updates",
    description: "Downloads and files used to install them",
    color: "bg-series-3",
  },
  {
    kind: "other",
    label: "Other",
    description: "Settings, saved API key, caches, logs and crash reports",
    color: "bg-track",
  },
] as const;

function sumByLocation(traces: readonly DiskTrace[]) {
  const totals = new Map<string, number>();
  for (const { location, bytes } of traces) {
    totals.set(location, (totals.get(location) ?? 0) + bytes);
  }
  return [...totals].sort(([, a], [, b]) => b - a);
}

function sumBytes(traces: readonly DiskTrace[]) {
  return traces.reduce((total, { bytes }) => total + bytes, 0);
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

  const usage = parts.map((part) => ({
    ...part,
    bytes: sumBytes(traces.filter(({ kind }) => kind === part.kind)),
  }));

  return (
    <div className="grid gap-6">
      <Item.Group>
        <div className="grid gap-2 py-4">
          <div className="flex justify-between gap-6">
            <span>Used by Jaquelene</span>
            <span className="tabular-nums">{formatBytes(sumBytes(traces))}</span>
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
          {sumByLocation(traces).map(([location, bytes]) => (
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

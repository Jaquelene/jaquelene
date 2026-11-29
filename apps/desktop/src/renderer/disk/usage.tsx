import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";
import { SeriesItem } from "#renderer/series-item.tsx";

const kindDetails: Record<DiskTraceKind, { label: string; description: string; color: string }> = {
  chats: { label: "Chats", description: "Your saved chats", color: "bg-series-1" },
  updates: {
    label: "Updates",
    description: "Update downloads and leftover files",
    color: "bg-series-2",
  },
  caches: {
    label: "Caches",
    description: "Files that help Jaquelene load faster",
    color: "bg-series-3",
  },
  other: {
    label: "Other",
    description: "Settings, saved API key, logs, crash reports and temporary files",
    color: "bg-track",
  },
};

function sumBytes(traces: readonly DiskTrace[]) {
  return traces.reduce((total, { bytes }) => total + bytes, 0);
}

export function DiskUsage({ traces }: { traces: readonly DiskTrace[] }) {
  const usage = DiskTraceKind.literals
    .map((kind) => ({
      kind,
      ...kindDetails[kind],
      bytes: sumBytes(traces.filter((trace) => trace.kind === kind)),
    }))
    .filter(({ bytes }) => bytes > 0);

  return (
    <Item.Group>
      <Item.Body>
        <Item.Header>
          <Item.Title>Jaquelene’s data</Item.Title>
          <span className="tabular-nums">{formatBytes(sumBytes(traces))}</span>
        </Item.Header>
        <div aria-hidden className="flex gap-0.5 overflow-hidden rounded-full">
          {usage.map(({ kind, label, color, bytes }) => (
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
      </Item.Body>
      {usage.map(({ kind, label, description, color, bytes }) => (
        <SeriesItem
          key={kind}
          label={label}
          description={description}
          color={color}
          value={formatBytes(bytes)}
        />
      ))}
    </Item.Group>
  );
}

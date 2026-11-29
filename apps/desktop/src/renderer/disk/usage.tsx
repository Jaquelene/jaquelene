import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";
import { Size } from "#renderer/disk/size.tsx";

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
      <div className="grid gap-2 py-4">
        <div className="flex justify-between gap-6">
          <span>Jaquelene’s data</span>
          <span className="tabular-nums">{formatBytes(sumBytes(traces))}</span>
        </div>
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
          <Size bytes={bytes} />
        </Item.Root>
      ))}
    </Item.Group>
  );
}

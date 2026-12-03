import { Item } from "@jaquelene/ui/item";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { formatBytes } from "#renderer/disk/format-bytes.ts";
import { SeriesItem } from "#renderer/series-item.tsx";

const kindDetails: Record<DiskTraceKind, { label: string; description: string; color: string }> = {
  campaigns: {
    label: "Campaigns",
    description: "Your campaigns, their messages and drafts",
    color: "bg-series-1",
  },
  documents: { label: "Documents", description: "Your document library", color: "bg-series-2" },
  usage: { label: "Usage history", description: "Token and cost records", color: "bg-series-3" },
  updates: {
    label: "Updates",
    description: "Update downloads and leftover files",
    color: "bg-series-4",
  },
  caches: {
    label: "Caches",
    description: "Files that help Jaquelene load faster",
    color: "bg-series-5",
  },
  other: {
    label: "Other",
    description:
      "Settings, saved API key, database upkeep, logs, crash reports and temporary files",
    color: "bg-series-other",
  },
};

export function DiskUsage({ traces }: { traces: readonly DiskTrace[] }) {
  const bytesByKind = new Map<DiskTraceKind, number>();
  let totalBytes = 0;
  for (const { kind, bytes } of traces) {
    totalBytes += bytes;
    bytesByKind.set(kind, (bytesByKind.get(kind) ?? 0) + bytes);
  }
  const usage = DiskTraceKind.literals.flatMap((kind) => {
    const bytes = bytesByKind.get(kind) ?? 0;
    return bytes > 0 ? [{ kind, ...kindDetails[kind], bytes, value: formatBytes(bytes) }] : [];
  });

  return (
    <Item.Group>
      <Item.Body>
        <Item.Header>
          <Item.Title>Jaquelene’s data</Item.Title>
          <span className="tabular-nums">{formatBytes(totalBytes)}</span>
        </Item.Header>
        <div aria-hidden className="flex gap-0.5 overflow-hidden rounded-full">
          {usage.map(({ kind, label, color, bytes, value }) => (
            <Tooltip.Root key={kind}>
              <Tooltip.Trigger
                render={<div className={`h-2 min-w-1 ${color}`} style={{ flexGrow: bytes }} />}
              />
              <Tooltip.Content>
                {label} · {value}
              </Tooltip.Content>
            </Tooltip.Root>
          ))}
        </div>
      </Item.Body>
      {usage.map(({ kind, label, description, color, value }) => (
        <SeriesItem
          key={kind}
          label={label}
          description={description}
          color={color}
          value={value}
        />
      ))}
    </Item.Group>
  );
}

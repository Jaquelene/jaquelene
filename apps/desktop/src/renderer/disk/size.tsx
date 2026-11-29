import { formatBytes } from "#renderer/disk/format-bytes.ts";

export function Size({ bytes }: { bytes: number }) {
  return <span className="text-muted tabular-nums">{formatBytes(bytes)}</span>;
}

import type { DiskTrace } from "#bridge/disk.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const diskTraces = createLiveValue((backend) => backend.WatchDiskTraces());

export function sumBytes(traces: readonly DiskTrace[]) {
  return traces.reduce((total, { bytes }) => total + bytes, 0);
}

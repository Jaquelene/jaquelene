import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const DiskTraceKind = Schema.Literals([
  "campaigns",
  "assistant",
  "documents",
  "images",
  "caches",
  "other",
]);
export type DiskTraceKind = typeof DiskTraceKind.Type;

export const DiskTracePlace = Schema.Literals([
  "appData",
  "caches",
  "crashReports",
  "logs",
  "networkData",
  "preferences",
  "temporaryFiles",
  "updateFiles",
  "windowState",
]);
export type DiskTracePlace = typeof DiskTracePlace.Type;

export const DiskTrace = Schema.Struct({
  kind: DiskTraceKind,
  place: DiskTracePlace,
  path: Schema.String,
  displayPath: Schema.String,
  bytes: Schema.Number,
});
export type DiskTrace = typeof DiskTrace.Type;

export class DiskRpcs extends RpcGroup.make(
  Rpc.make("WatchDiskTraces", {
    success: Schema.NullOr(Schema.Array(DiskTrace)),
    stream: true,
  }),
  Rpc.make("ShowDiskTrace", { payload: { path: Schema.String } }),
) {}

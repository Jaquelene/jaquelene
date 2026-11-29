import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const DiskTraceKind = Schema.Literals(["chats", "updates", "other"]);
export type DiskTraceKind = typeof DiskTraceKind.Type;

export const DiskPlace = Schema.Literals([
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
export type DiskPlace = typeof DiskPlace.Type;

export const DiskTrace = Schema.Struct({
  kind: DiskTraceKind,
  place: DiskPlace,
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
  Rpc.make("ShowInFinder", { payload: { path: Schema.String } }),
) {}

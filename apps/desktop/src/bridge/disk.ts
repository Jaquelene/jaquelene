import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const DiskTraceKind = Schema.Literals(["app", "chats", "updates", "other"]);
export type DiskTraceKind = typeof DiskTraceKind.Type;

export const DiskTrace = Schema.Struct({
  kind: DiskTraceKind,
  location: Schema.String,
  bytes: Schema.Number,
});
export type DiskTrace = typeof DiskTrace.Type;

export class DiskRpcs extends RpcGroup.make(
  Rpc.make("WatchDiskTraces", {
    success: Schema.NullOr(Schema.Array(DiskTrace)),
    stream: true,
  }),
) {}

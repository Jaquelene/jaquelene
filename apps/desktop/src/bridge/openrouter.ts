import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const OpenRouterProblem = Schema.Literals([
  "InvalidKey",
  "ManagementKey",
  "CheckFailed",
  "StorageFailed",
]);
export type OpenRouterProblem = typeof OpenRouterProblem.Type;

export class OpenRouterError extends Schema.TaggedError<OpenRouterError>()("OpenRouterError", {
  problem: OpenRouterProblem,
}) {}

export const OpenRouterConnection = Schema.Union([
  Schema.TaggedStruct("Checking", {}),
  Schema.TaggedStruct("Disconnected", {}),
  Schema.TaggedStruct("Connected", { keyLabel: Schema.String }),
  Schema.TaggedStruct("Failed", { problem: OpenRouterProblem }),
]);
export type OpenRouterConnection = typeof OpenRouterConnection.Type;

export const OpenRouterState = Schema.Struct({
  connection: OpenRouterConnection,
  zeroDataRetention: Schema.Boolean,
});
export type OpenRouterState = typeof OpenRouterState.Type;

export class OpenRouterRpcs extends RpcGroup.make(
  Rpc.make("WatchOpenRouter", { success: OpenRouterState, stream: true }),
  Rpc.make("CheckOpenRouter"),
  Rpc.make("ConnectOpenRouter", {
    payload: { key: Schema.Redacted(Schema.String) },
    error: OpenRouterError,
  }),
  Rpc.make("DisconnectOpenRouter", { error: OpenRouterError }),
  Rpc.make("SetOpenRouterZeroDataRetention", {
    payload: { enabled: Schema.Boolean },
    error: OpenRouterError,
  }),
) {}

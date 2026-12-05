import { defineSetting } from "@jaquelene/settings";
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

export const openRouterZeroDataRetention = defineSetting({
  key: "openrouter.zeroDataRetention",
  schema: Schema.Boolean,
  default: false,
});

export class OpenRouterRpcs extends RpcGroup.make(
  Rpc.make("WatchOpenRouter", { success: OpenRouterConnection, stream: true }),
  Rpc.make("CheckOpenRouter"),
  Rpc.make("ConnectOpenRouter", {
    payload: { key: Schema.Redacted(Schema.String) },
    error: OpenRouterError,
  }),
  Rpc.make("DisconnectOpenRouter"),
) {}

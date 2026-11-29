import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const ProviderId = Schema.Literals(["openrouter"]);
export type ProviderId = typeof ProviderId.Type;

export const Effort = Schema.Literals(["none", "minimal", "low", "medium", "high", "xhigh", "max"]);
export type Effort = typeof Effort.Type;

export const ModelChoice = Schema.Struct({
  provider: ProviderId,
  model: Schema.NonEmptyString,
  effort: Schema.NullOr(Effort),
});
export type ModelChoice = typeof ModelChoice.Type;

export const Brand = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
});
export type Brand = typeof Brand.Type;

export const Capability = Schema.Literals(["vision", "reasoning", "tools"]);
export type Capability = typeof Capability.Type;

export const Model = Schema.Struct({
  id: Schema.String,
  maker: Brand,
  name: Schema.String,
  contextLength: Schema.Number,
  promptPrice: Schema.Number,
  completionPrice: Schema.Number,
  capabilities: Schema.Array(Capability),
  efforts: Schema.Array(Effort),
});
export type Model = typeof Model.Type;

export const ModelsState = Schema.Union([
  Schema.TaggedStruct("Loading", {}),
  Schema.TaggedStruct("Disconnected", {}),
  Schema.TaggedStruct("Failed", {}),
  Schema.TaggedStruct("Ready", { models: Schema.Array(Model) }),
]);
export type ModelsState = typeof ModelsState.Type;

export const Provider = Schema.Struct({
  id: ProviderId,
  name: Schema.String,
  models: ModelsState,
});
export type Provider = typeof Provider.Type;

export class ProviderRpcs extends RpcGroup.make(
  Rpc.make("WatchProviders", { success: Schema.Array(Provider), stream: true }),
) {}

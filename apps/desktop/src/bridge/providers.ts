import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const ProviderId = Schema.Literals(["openrouter", "codex", "claude"]);
export type ProviderId = typeof ProviderId.Type;

export const Effort = Schema.Literals(["none", "minimal", "low", "medium", "high", "xhigh", "max"]);
export type Effort = typeof Effort.Type;

export const ModelChoice = Schema.Struct({
  provider: ProviderId,
  model: Schema.NonEmptyString,
  effort: Schema.NullOr(Effort),
});
export type ModelChoice = typeof ModelChoice.Type;

export function isSameModel(a: ModelChoice, b: ModelChoice) {
  return a.provider === b.provider && a.model === b.model;
}

export const Brand = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
});
export type Brand = typeof Brand.Type;

export const Capability = Schema.Literals(["vision", "reasoning", "tools", "imageGeneration"]);
export type Capability = typeof Capability.Type;

export const Pricing = Schema.Union([
  Schema.TaggedStruct("Metered", {
    inputPerMillion: Schema.Number,
    outputPerMillion: Schema.Number,
  }),
  Schema.TaggedStruct("Subscription", {}),
  Schema.TaggedStruct("PayPerUse", {}),
]);
export type Pricing = typeof Pricing.Type;

export const Model = Schema.Struct({
  id: Schema.String,
  maker: Brand,
  name: Schema.String,
  contextLength: Schema.NullOr(Schema.Number),
  pricing: Pricing,
  capabilities: Schema.Array(Capability),
  efforts: Schema.Array(Effort),
});
export type Model = typeof Model.Type;

export const ModelsState = Schema.Union([
  Schema.TaggedStruct("Loading", {}),
  Schema.TaggedStruct("ActionNeeded", { message: Schema.String }),
  Schema.TaggedStruct("Failed", {}),
  Schema.TaggedStruct("Ready", { models: Schema.Array(Model) }),
]);
export type ModelsState = typeof ModelsState.Type;

export const popularityRanked: ReadonlySet<ProviderId> = new Set(["openrouter"]);

export const providerNames = {
  openrouter: "OpenRouter",
  codex: "Codex",
  claude: "Claude Code",
} as const satisfies Record<ProviderId, string>;

export function providerBrand(id: ProviderId): Brand {
  return { id, name: providerNames[id] };
}

export type ProviderKind = "api" | "harness";

export const providerKinds = {
  openrouter: "api",
  codex: "harness",
  claude: "harness",
} as const satisfies Record<ProviderId, ProviderKind>;

export type ProviderIdOf<Kind extends ProviderKind> = {
  [Id in ProviderId]: (typeof providerKinds)[Id] extends Kind ? Id : never;
}[ProviderId];

export function providerIdsOf<Kind extends ProviderKind>(
  kind: Kind,
): ReadonlyArray<ProviderIdOf<Kind>> {
  return ProviderId.literals.filter((id): id is ProviderIdOf<Kind> => providerKinds[id] === kind);
}

export const Provider = Schema.Struct({
  id: ProviderId,
  name: Schema.String,
  models: ModelsState,
});
export type Provider = typeof Provider.Type;

export class ProviderRpcs extends RpcGroup.make(
  Rpc.make("WatchProviders", { success: Schema.Array(Provider), stream: true }),
) {}

import { Effect, Option, type Redacted, Schema } from "effect";
import { HttpClientRequest, HttpClientResponse } from "effect/http";
import type { Account } from "./account.ts";
import { Effort } from "./effort.ts";
import { asRequestError, failWithResponse } from "./error.ts";
import { send } from "./request.ts";

const chatEndpoint = "/api/v1/chat/completions";
const imagesEndpoint = "/api/v1/images";
const tokensPerPrice = 1_000_000;

const makerIds: Partial<Record<string, string>> = {
  "bytedance-seed": "bytedance",
  "meta-llama": "meta",
  mistralai: "mistral",
  moonshotai: "moonshot",
  "x-ai": "xai",
  "z-ai": "zai",
};

function splitName(id: string, fullName: string) {
  const slug = id.split("/", 1)[0] ?? id;
  const [, makerName = slug, name = fullName] = /^(.+?): (.+)$/.exec(fullName) ?? [];
  return { maker: { id: makerIds[slug] ?? slug, name: makerName }, name };
}

const capabilities = ["vision", "reasoning", "tools", "imageGeneration"] as const;
type Capability = (typeof capabilities)[number];

export interface OpenRouterModel {
  readonly id: string;
  readonly maker: { readonly id: string; readonly name: string };
  readonly name: string;
  readonly contextLength: number;
  readonly promptPricePerMillion: number;
  readonly completionPricePerMillion: number;
  readonly capabilities: ReadonlyArray<Capability>;
  readonly efforts: ReadonlyArray<Effort>;
}

const ModelsResponse = Schema.Struct({ data: Schema.Array(Schema.Unknown) });

const ApiModel = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  context_length: Schema.Number,
  endpoints: Schema.Array(Schema.String),
  architecture: Schema.Struct({ input_modalities: Schema.Array(Schema.String) }),
  supported_parameters: Schema.Array(Schema.String),
  pricing: Schema.Struct({
    prompt: Schema.NumberFromString,
    completion: Schema.NumberFromString,
  }),
  reasoning: Schema.optionalKey(
    Schema.NullOr(
      Schema.Struct({
        supported_efforts: Schema.optionalKey(Schema.NullOr(Schema.Array(Schema.String))),
      }),
    ),
  ),
});

const decodeModel = Schema.decodeUnknownOption(ApiModel);

function choosesAnotherModel({ id, pricing }: typeof ApiModel.Type) {
  return id.startsWith("~") || id.startsWith("openrouter/") || pricing.prompt < 0;
}

function getCapabilities({ architecture, endpoints, supported_parameters }: typeof ApiModel.Type) {
  const supports: Record<Capability, boolean> = {
    vision: architecture.input_modalities.includes("image"),
    reasoning: supported_parameters.includes("reasoning"),
    tools: supported_parameters.includes("tools"),
    imageGeneration: endpoints.includes(imagesEndpoint),
  };
  return capabilities.filter((capability) => supports[capability]);
}

const fetchModels = Effect.fnUntraced(function* (
  path: string,
  urlParams: Record<string, string>,
  key: Redacted.Redacted,
) {
  const response = yield* send(HttpClientRequest.get(path, { urlParams }), key);
  if (response.status !== 200) return yield* failWithResponse(response);
  const { data } = yield* HttpClientResponse.schemaBodyJson(ModelsResponse)(response);
  return data.flatMap((model) => Option.toArray(decodeModel(model)));
});

const fetchAvailableModels = Effect.fnUntraced(function* ({ key, zeroDataRetention }: Account) {
  const [available, withoutRetention] = yield* Effect.all(
    [
      fetchModels("/models/user", { sort: "most-popular" }, key),
      zeroDataRetention ? fetchModels("/models", { zdr: "true" }, key) : Effect.succeed(null),
    ],
    { concurrency: "unbounded" },
  );
  const allowedIds = withoutRetention && new Set(withoutRetention.map(({ id }) => id));
  return available.filter(
    (model) => !choosesAnotherModel(model) && (!allowedIds || allowedIds.has(model.id)),
  );
}, Effect.timeout("30 seconds"));

export const listModels = Effect.fnUntraced(function* (account: Account) {
  const available = yield* fetchAvailableModels(account);
  return available
    .filter(({ endpoints }) => endpoints.includes(chatEndpoint))
    .map((model): OpenRouterModel => ({
      id: model.id,
      ...splitName(model.id, model.name),
      contextLength: model.context_length,
      promptPricePerMillion: model.pricing.prompt * tokensPerPrice,
      completionPricePerMillion: model.pricing.completion * tokensPerPrice,
      capabilities: getCapabilities(model),
      efforts: Effort.literals.filter((effort) =>
        model.reasoning?.supported_efforts?.includes(effort),
      ),
    }));
});

export const canGenerateImages = Effect.fnUntraced(function* (account: Account, model: string) {
  const available = yield* fetchAvailableModels(account);
  return available.some(({ id, endpoints }) => id === model && endpoints.includes(imagesEndpoint));
}, Effect.mapError(asRequestError));

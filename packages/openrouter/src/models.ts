import { Effect, Option, type Redacted, Schema } from "effect";
import { HttpClientRequest, HttpClientResponse } from "effect/http";
import { send } from "./request.ts";

const chatEndpoint = "/api/v1/chat/completions";
const tokensPerPrice = 1_000_000;

const ModelsResponse = Schema.Struct({ data: Schema.Array(Schema.Unknown) });

const ApiModel = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  context_length: Schema.Number,
  endpoints: Schema.Array(Schema.String),
  pricing: Schema.Struct({
    prompt: Schema.NumberFromString,
    completion: Schema.NumberFromString,
  }),
});

const decodeModel = Schema.decodeUnknownOption(ApiModel);

function choosesAnotherModel({ id, pricing }: typeof ApiModel.Type) {
  return id.startsWith("~") || id.startsWith("openrouter/") || pricing.prompt < 0;
}

const fetchModels = Effect.fnUntraced(function* (
  path: string,
  urlParams: Record<string, string>,
  key: Redacted.Redacted,
) {
  const response = yield* send(HttpClientRequest.get(path, { urlParams }), key);
  const { data } = yield* HttpClientResponse.filterStatusOk(response).pipe(
    Effect.flatMap(HttpClientResponse.schemaBodyJson(ModelsResponse)),
  );
  return data.flatMap((model) => Option.toArray(decodeModel(model)));
});

interface ListModelsOptions {
  key: Redacted.Redacted;
  zeroDataRetention: boolean;
}

export const listModels = Effect.fnUntraced(function* ({
  key,
  zeroDataRetention,
}: ListModelsOptions) {
  const [available, withoutRetention] = yield* Effect.all(
    [
      fetchModels("/models/user", { sort: "most-popular" }, key),
      zeroDataRetention ? fetchModels("/models", { zdr: "true" }, key) : Effect.succeed(null),
    ],
    { concurrency: "unbounded" },
  );
  const allowedIds = withoutRetention && new Set(withoutRetention.map(({ id }) => id));

  return available
    .filter(
      (model) =>
        model.endpoints.includes(chatEndpoint) &&
        !choosesAnotherModel(model) &&
        (!allowedIds || allowedIds.has(model.id)),
    )
    .map(({ id, name, context_length, pricing }) => ({
      id,
      name,
      contextLength: context_length,
      promptPrice: pricing.prompt * tokensPerPrice,
      completionPrice: pricing.completion * tokensPerPrice,
    }));
}, Effect.timeout("30 seconds"));

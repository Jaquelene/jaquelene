import { Effect, Schema } from "effect";
import { HttpClientRequest, HttpClientResponse } from "effect/http";
import { type Account, providerPreferences } from "./account.ts";
import { asRequestError, failWithResponse, RequestError } from "./error.ts";
import { optional } from "./optional.ts";
import { send } from "./request.ts";
import { ApiUsage, readUsage } from "./usage.ts";

export interface ImageRequest extends Account {
  readonly model: string;
  readonly prompt: string;
  readonly references?: ReadonlyArray<string>;
  readonly aspectRatio?: string;
}

export function toImagePart(url: string) {
  return { type: "image_url", image_url: { url } };
}

const ImageResponse = Schema.Struct({
  data: Schema.Array(Schema.Struct({ b64_json: optional(Schema.Uint8ArrayFromBase64) })),
  usage: optional(ApiUsage),
});

export const generateImage = Effect.fnUntraced(function* (request: ImageRequest) {
  const response = yield* send(
    HttpClientRequest.post("/images").pipe(
      HttpClientRequest.bodyJsonUnsafe({
        model: request.model,
        prompt: request.prompt,
        ...(request.references?.length && {
          input_references: request.references.map(toImagePart),
        }),
        ...(request.aspectRatio && { aspect_ratio: request.aspectRatio }),
        n: 1,
        response_format: "b64_json",
        provider: providerPreferences(request),
      }),
    ),
    request.key,
  );
  if (response.status !== 200) return yield* failWithResponse(response);
  const { data, usage } = yield* HttpClientResponse.schemaBodyJson(ImageResponse)(response);
  const image = data[0]?.b64_json;
  if (!image) return yield* new RequestError({ reason: "Failed", detail: "No image returned." });
  return { data: image, usage: usage ? readUsage(usage) : null };
}, Effect.mapError(asRequestError));

import type { Account } from "@jaquelene/openrouter/account";
import type { RequestError, RequestErrorReason } from "@jaquelene/openrouter/error";
import { generateImage } from "@jaquelene/openrouter/image";
import { canGenerateImages } from "@jaquelene/openrouter/models";
import { Effect, Stream } from "effect";
import { HttpClient } from "effect/http";
import {
  type ImageEvent,
  ImageGenerationError,
  type ImageGenerationErrorReason,
  type ImageGenerator,
} from "./image-generation.ts";

const reasons: Record<RequestErrorReason, ImageGenerationErrorReason> = {
  InvalidKey: "Setup",
  NoCredits: "UsageLimit",
  RateLimited: "RateLimited",
  NoProvider: "Setup",
  Unavailable: "Unavailable",
  TooLong: "Failed",
  Blocked: "Blocked",
  ConnectionFailed: "Unavailable",
  Failed: "Failed",
};

function toError({ reason, detail }: RequestError) {
  return new ImageGenerationError({ reason: reasons[reason], detail });
}

export const makeOpenRouterImageGenerator = Effect.fnUntraced(function* (
  account: Effect.Effect<Account, ImageGenerationError>,
) {
  const http = yield* HttpClient.HttpClient;
  const withAccount = <A>(
    use: (account: Account) => Effect.Effect<A, RequestError, HttpClient.HttpClient>,
  ) =>
    Effect.flatMap(account, (current) =>
      use(current).pipe(
        Effect.mapError(toError),
        Effect.provideService(HttpClient.HttpClient, http),
      ),
    );

  const generator: ImageGenerator = {
    canGenerate: (model) => withAccount((current) => canGenerateImages(current, model)),
    generate: (request) =>
      Stream.unwrap(
        Effect.map(account, (current) =>
          Stream.concat(
            Stream.succeed<ImageEvent>({ _tag: "Started" }),
            Stream.fromEffect(
              withAccount(() => generateImage({ ...current, ...request })).pipe(
                Effect.map((data): ImageEvent => ({ _tag: "Generated", data })),
              ),
            ),
          ),
        ),
      ),
  };
  return generator;
});

import { Data, type Effect, type Stream } from "effect";

export interface ImageRequest {
  readonly model: string;
  readonly prompt: string;
}

export type ImageEvent =
  | { readonly _tag: "Started" }
  | { readonly _tag: "Generated"; readonly data: Uint8Array };

export type ImageGenerationErrorReason =
  | "Unsupported"
  | "Setup"
  | "UsageLimit"
  | "RateLimited"
  | "Blocked"
  | "Unavailable"
  | "Failed";

export class ImageGenerationError extends Data.TaggedError("ImageGenerationError")<{
  readonly reason: ImageGenerationErrorReason;
  readonly detail?: string;
}> {}

export interface ImageGenerator {
  readonly canGenerate: (model: string) => Effect.Effect<boolean, ImageGenerationError>;
  readonly generate: (request: ImageRequest) => Stream.Stream<ImageEvent, ImageGenerationError>;
}

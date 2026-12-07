import { Data, type Effect, type Stream } from "effect";

export interface ImageRequest {
  readonly model: string;
  readonly prompt: string;
  readonly references?: ReadonlyArray<string>;
  readonly aspectRatio?: string;
}

export interface ImageUsage {
  readonly inputTokens: number | null;
  readonly cachedInputTokens: number | null;
  readonly cacheWriteTokens: number | null;
  readonly outputTokens: number | null;
  readonly reasoningTokens: number | null;
  readonly cost: number | null;
}

export type ImageEvent =
  | { readonly _tag: "Started" }
  | { readonly _tag: "Usage"; readonly usage: ImageUsage }
  | { readonly _tag: "Generated"; readonly data: Uint8Array };

export type ImageGenerationErrorReason =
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

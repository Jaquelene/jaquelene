import type { CodexClient, CodexError, CodexErrorReason } from "@jaquelene/codex/client";
import { Effect, Stream } from "effect";
import {
  ImageGenerationError,
  type ImageGenerationErrorReason,
  type ImageGenerator,
} from "./image-generation.ts";

const reasons: Record<CodexErrorReason, ImageGenerationErrorReason> = {
  NotInstalled: "Setup",
  Outdated: "Setup",
  SignedOut: "Setup",
  UsageLimit: "UsageLimit",
  RateLimited: "RateLimited",
  TooLong: "Failed",
  Unavailable: "Unavailable",
  Blocked: "Blocked",
  Stopped: "Unavailable",
  Failed: "Failed",
};

function toError({ reason, detail }: CodexError) {
  return new ImageGenerationError({ reason: reasons[reason], detail });
}

export function makeCodexImageGenerator(client: CodexClient): ImageGenerator {
  const canGenerate = () => Effect.mapError(client.canGenerateImages, toError);

  return {
    canGenerate,
    generate: (request) =>
      Stream.unwrap(
        Effect.map(canGenerate(), (can) =>
          can
            ? Stream.mapError(client.generateImage(request), toError)
            : Stream.fail(new ImageGenerationError({ reason: "Unsupported" })),
        ),
      ),
  };
}

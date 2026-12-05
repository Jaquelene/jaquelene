import { randomUUID } from "node:crypto";
import {
  type ImageEvent,
  ImageGenerationError,
  type ImageGenerationErrorReason,
} from "@jaquelene/image-generation";
import { dataUrl, normalizeImage } from "@jaquelene/imaging";
import { Cause, Context, Data, Effect, Exit, Layer, Option, Stream } from "effect";
import {
  type ImageFailureReason,
  ImageNotMade,
  type ImageReference,
  UnsupportedAsset,
} from "#bridge/assets.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { FailureReason } from "#bridge/usage.ts";
import { Assets } from "#main/assets/assets.ts";
import { detailSize, toImageUrl } from "#main/assets/model-images.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { type Usage, type UsageRecord, UsageStore } from "#main/usage/usage-store.ts";

export class CannotMakeImages extends Data.TaggedError("CannotMakeImages") {}

export class MissingImage extends Data.TaggedError("MissingImage")<{
  readonly assetId: string;
}> {}

export interface ImageOrder {
  readonly choice: Pick<ModelChoice, "provider" | "model">;
  readonly prompt: string;
  readonly references: ReadonlyArray<ImageReference>;
  readonly origin: Pick<UsageRecord, "chatId" | "messageId">;
}

export type ImageMakerError =
  | CannotMakeImages
  | MissingImage
  | ImageGenerationError
  | UnsupportedAsset;

export function toImageNotMade(error: ImageMakerError) {
  const reason: ImageFailureReason =
    error._tag === "ImageGenerationError" ? error.reason : error._tag;
  return new ImageNotMade({ reason });
}

const failureReasons: Record<ImageGenerationErrorReason, FailureReason> = {
  Setup: "setup",
  UsageLimit: "limit",
  RateLimited: "limit",
  Blocked: "blocked",
  Unavailable: "unavailable",
  Failed: "other",
};

function outcomeOf(
  exit: Exit.Exit<unknown, ImageGenerationError>,
): Pick<UsageRecord, "outcome" | "failureReason"> {
  if (Exit.isSuccess(exit)) return { outcome: "complete", failureReason: null };
  if (Cause.hasInterruptsOnly(exit.cause)) return { outcome: "stopped", failureReason: null };
  const error = Cause.squash(exit.cause);
  const failureReason =
    error instanceof ImageGenerationError ? failureReasons[error.reason] : "other";
  return { outcome: "failed", failureReason };
}

function recordUsage(
  store: UsageStore["Service"],
  target: Pick<UsageRecord, "provider" | "model" | "chatId" | "messageId">,
  events: Stream.Stream<ImageEvent, ImageGenerationError>,
) {
  return Stream.suspend(() => {
    const createdAt = Date.now();
    let usage: Usage | null = null;
    return events.pipe(
      Stream.tap((event) =>
        Effect.sync(() => {
          if (event._tag === "Usage") usage = event.usage;
        }),
      ),
      Stream.onExit((exit) =>
        Effect.ignoreCause(
          store.save({
            ...target,
            id: randomUUID(),
            kind: "image",
            upstreamProvider: null,
            generationId: null,
            inputCharacters: null,
            contextWindow: null,
            usage,
            ...outcomeOf(exit),
            createdAt,
          }),
          { log: true },
        ),
      ),
    );
  });
}

export class ImageMaker extends Context.Service<
  ImageMaker,
  { readonly make: (order: ImageOrder) => Effect.Effect<Uint8Array, ImageMakerError> }
>()("@jaquelene/desktop/ImageMaker") {
  static readonly layer = Layer.effect(ImageMaker)(
    Effect.gen(function* () {
      const assets = yield* Assets;
      const providers = yield* ChatProviders;
      const usageStore = yield* UsageStore;

      const readReference = (
        reference: ImageReference,
      ): Effect.Effect<string, MissingImage | UnsupportedAsset> => {
        if ("image" in reference) {
          return Effect.flatMap(
            Effect.promise(() => normalizeImage(reference.image).catch(() => null)),
            (image) =>
              image
                ? Effect.succeed(dataUrl(image.mime, image.data))
                : Effect.fail(new UnsupportedAsset()),
          );
        }
        const { assetId } = reference;
        return Effect.flatMap(assets.readRendition(assetId, detailSize), (data) =>
          data ? Effect.succeed(toImageUrl(data)) : Effect.fail(new MissingImage({ assetId })),
        );
      };

      return ImageMaker.of({
        make: Effect.fnUntraced(function* ({
          choice: { provider, model },
          prompt,
          references,
          origin,
        }: ImageOrder) {
          const images = providers[provider].images;
          if (!images || !(yield* images.canGenerate(model))) {
            return yield* new CannotMakeImages();
          }
          const referenceUrls = yield* Effect.forEach(references, readReference, {
            concurrency: "unbounded",
          });
          const image = yield* recordUsage(
            usageStore,
            { provider, model, ...origin },
            images.generate({ model, prompt, references: referenceUrls }),
          ).pipe(
            Stream.filter((event) => event._tag === "Generated"),
            Stream.runLast,
          );
          if (Option.isNone(image)) return yield* new ImageGenerationError({ reason: "Failed" });
          return image.value.data;
        }),
      });
    }),
  );
}

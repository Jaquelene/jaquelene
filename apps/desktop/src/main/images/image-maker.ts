import { randomUUID } from "node:crypto";
import {
  type ImageEvent,
  ImageGenerationError,
  type ImageGenerationErrorReason,
} from "@jaquelene/image-generation";
import { Cause, Context, Data, Effect, Exit, Layer, Option, Stream } from "effect";
import type { AspectRatio, UnsupportedImage } from "#bridge/images.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { FailureReason } from "#bridge/usage.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { detailSize, toImageUrl } from "#main/images/model-images.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { type Usage, type UsageRecord, UsageStore } from "#main/usage/usage-store.ts";

export class CannotMakeImages extends Data.TaggedError("CannotMakeImages") {}

export class MissingImage extends Data.TaggedError("MissingImage")<{
  readonly imageId: string;
}> {}

export interface ImageOrder {
  readonly choice: Pick<ModelChoice, "provider" | "model">;
  readonly name: string;
  readonly prompt: string;
  readonly references: ReadonlyArray<string>;
  readonly aspectRatio: AspectRatio | undefined;
  readonly origin: Pick<UsageRecord, "chatId" | "messageId">;
}

export type ImageMakerError =
  | CannotMakeImages
  | MissingImage
  | ImageGenerationError
  | UnsupportedImage;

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
  { readonly make: (order: ImageOrder) => Effect.Effect<string, ImageMakerError> }
>()("@jaquelene/desktop/ImageMaker") {
  static readonly layer = Layer.effect(ImageMaker)(
    Effect.gen(function* () {
      const imageStore = yield* ImageStore;
      const providers = yield* ChatProviders;
      const usageStore = yield* UsageStore;

      const readReference = (imageId: string) =>
        Effect.flatMap(imageStore.readRendition(imageId, detailSize), (data) =>
          data ? Effect.succeed(toImageUrl(data)) : Effect.fail(new MissingImage({ imageId })),
        );

      return ImageMaker.of({
        make: Effect.fnUntraced(function* ({
          choice: { provider, model },
          name,
          prompt,
          references,
          aspectRatio,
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
            images.generate({
              model,
              prompt,
              references: referenceUrls,
              ...(aspectRatio && { aspectRatio }),
            }),
          ).pipe(
            Stream.filter((event) => event._tag === "Generated"),
            Stream.runLast,
          );
          if (Option.isNone(image)) return yield* new ImageGenerationError({ reason: "Failed" });
          return yield* imageStore.add(image.value.data, name, {
            folderId: null,
            provenance: {
              prompt,
              provider,
              model,
              referenceIds: references,
              chatId: origin.chatId,
            },
          });
        }),
      });
    }),
  );
}

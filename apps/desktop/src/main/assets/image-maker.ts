import { ImageGenerationError } from "@jaquelene/image-generation";
import { Context, Data, Effect, Layer, Option, Stream } from "effect";
import type { UnsupportedAsset } from "#bridge/assets.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { Assets } from "#main/assets/assets.ts";
import { detailSize, toImageUrl } from "#main/assets/model-images.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { recordImageUsage } from "#main/providers/record-usage.ts";
import { type UsageRecord, UsageStore } from "#main/usage/usage-store.ts";

export class CannotMakeImages extends Data.TaggedError("CannotMakeImages") {}

export class MissingImage extends Data.TaggedError("MissingImage")<{
  readonly assetId: string;
}> {}

export interface ImageOrder {
  readonly choice: Pick<ModelChoice, "provider" | "model">;
  readonly name: string;
  readonly prompt: string;
  readonly references: ReadonlyArray<string>;
  readonly origin: Pick<UsageRecord, "chatId" | "messageId">;
}

export type ImageMakerError =
  | CannotMakeImages
  | MissingImage
  | ImageGenerationError
  | UnsupportedAsset;

export class ImageMaker extends Context.Service<
  ImageMaker,
  { readonly make: (order: ImageOrder) => Effect.Effect<string, ImageMakerError> }
>()("@jaquelene/desktop/ImageMaker") {
  static readonly layer = Layer.effect(ImageMaker)(
    Effect.gen(function* () {
      const assets = yield* Assets;
      const providers = yield* ChatProviders;
      const usageStore = yield* UsageStore;

      const readReference = (assetId: string) =>
        Effect.flatMap(assets.readRendition(assetId, detailSize), (data) =>
          data ? Effect.succeed(toImageUrl(data)) : Effect.fail(new MissingImage({ assetId })),
        );

      return ImageMaker.of({
        make: Effect.fnUntraced(function* ({
          choice: { provider, model },
          name,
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
          const image = yield* recordImageUsage(
            usageStore,
            { provider, model, ...origin },
            images.generate({ model, prompt, references: referenceUrls }),
          ).pipe(
            Stream.filter((event) => event._tag === "Generated"),
            Stream.runLast,
          );
          if (Option.isNone(image)) return yield* new ImageGenerationError({ reason: "Failed" });
          return yield* assets.add(image.value.data, name);
        }),
      });
    }),
  );
}

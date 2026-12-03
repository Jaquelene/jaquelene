import type { ImageGenerationErrorReason } from "@jaquelene/image-generation";
import { dataUrl, renditionMime } from "@jaquelene/imaging";
import { Effect, Option, Schema, Stream } from "effect";
import { Prompt, Tool, Toolkit } from "effect/ai";
import { toolInputs } from "#bridge/steps.ts";
import { Assets } from "#main/assets/assets.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { recordImageUsage } from "#main/providers/record-usage.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const seenSize = 1024;
const referenceSize = 2048;

const cannotMakeImages =
  "This chat's model can't make images. Tell the user to choose a model that can.";

const failures: Record<ImageGenerationErrorReason, string> = {
  Setup: "The model's provider isn't set up to make images.",
  UsageLimit: "The provider's image limit or credits ran out.",
  RateLimited: "Too many images were requested. Wait a moment before trying again.",
  Blocked: "The provider blocked this image.",
  Unavailable: "Image generation is unavailable right now.",
  Failed: "The image couldn't be made.",
};

const SeenImage = Schema.Struct({
  assetId: Schema.String,
  image: Schema.optionalKey(Schema.Uint8ArrayFromBase64),
});

function showImage({ assetId, image }: typeof SeenImage.Type) {
  return [
    Prompt.textPart({ text: JSON.stringify({ assetId }) }),
    ...(image ? [Prompt.filePart({ mediaType: renditionMime, data: image })] : []),
  ];
}

const ViewImage = Tool.make("ViewImage", {
  description:
    "Look at one of the user's images by its asset id, such as an image in a document embedded as ![Name](asset:assetId).",
  parameters: Schema.Struct(toolInputs.ViewImage),
  success: SeenImage,
  toModelOutput: showImage,
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

const GenerateImage = Tool.make("GenerateImage", {
  description:
    "Make one image from a detailed description with the chat's model, and save it to the user's images under name. To edit images or draw on them, pass their asset ids as references. You and the user see the result. Returns assetId; embed the image in documents as ![name](asset:assetId).",
  parameters: Schema.Struct(toolInputs.GenerateImage),
  success: SeenImage,
  toModelOutput: showImage,
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

export const ImageToolkit = Toolkit.make(ViewImage, GenerateImage);

export const makeImageToolHandlers = Effect.gen(function* () {
  const assets = yield* Assets;
  const chatStore = yield* ChatStore;
  const providers = yield* ChatProviders;
  const usageStore = yield* UsageStore;

  const readImage = (assetId: string, size: number) =>
    Effect.flatMap(assets.readRendition(assetId, size), (data) =>
      data ? Effect.succeed(data) : Effect.fail(`No image has the asset id ${assetId}.`),
    );

  return ImageToolkit.of({
    ViewImage: ({ assetId }) =>
      Effect.map(readImage(assetId, seenSize), (image) => ({ assetId, image })),
    GenerateImage: ({ name, prompt, references = [] }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const head = yield* chatStore.findHead(chatId);
        const choice = head?.choice;
        const images = choice && providers[choice.provider].images;
        if (!head?.lastMessageId || !choice || !images) {
          return yield* Effect.fail(cannotMakeImages);
        }
        const { provider, model } = choice;
        if (!(yield* images.canGenerate(model))) return yield* Effect.fail(cannotMakeImages);

        const referenceUrls = yield* Effect.forEach(
          references,
          (assetId) =>
            Effect.map(readImage(assetId, referenceSize), (data) => dataUrl(renditionMime, data)),
          { concurrency: "unbounded" },
        );
        const target = { provider, model, chatId, messageId: head.lastMessageId };
        const image = yield* recordImageUsage(
          usageStore,
          target,
          images.generate({ model, prompt, references: referenceUrls }),
        ).pipe(
          Stream.filter((event) => event._tag === "Generated"),
          Stream.runLast,
        );
        if (Option.isNone(image)) return yield* Effect.fail(failures.Failed);
        const assetId = yield* assets.add(image.value.data, name);
        const seen = yield* assets.readRendition(assetId, seenSize);
        return seen ? { assetId, image: seen } : { assetId };
      }).pipe(
        Effect.catchTags({
          ImageGenerationError: ({ reason, detail }) =>
            Effect.fail(detail ? `${failures[reason]} ${detail}` : failures[reason]),
          UnsupportedAsset: () => Effect.fail("The image couldn't be saved."),
        }),
      ),
  });
});

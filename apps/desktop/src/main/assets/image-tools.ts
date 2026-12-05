import type { ImageGenerationErrorReason } from "@jaquelene/image-generation";
import { renditionMime } from "@jaquelene/imaging";
import { Effect, Schema } from "effect";
import { Prompt, Tool, Toolkit } from "effect/ai";
import { imageModel } from "#bridge/assets.ts";
import { toolInputs } from "#bridge/steps.ts";
import { Assets } from "#main/assets/assets.ts";
import { ImageMaker, type ImageMakerError } from "#main/assets/image-maker.ts";
import { seenSize } from "#main/assets/model-images.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Settings } from "#main/settings/settings.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const cannotMakeImages =
  "The model can't make images. Tell the user to choose an image model in Settings → Images.";

const failures: Record<ImageGenerationErrorReason, string> = {
  Setup: "The model's provider isn't set up to make images.",
  UsageLimit: "The provider's image limit or credits ran out.",
  RateLimited: "Too many images were requested. Wait a moment before trying again.",
  Blocked: "The provider blocked this image.",
  Unavailable: "Image generation is unavailable right now.",
  Failed: "The image couldn't be made.",
};

function missingImage(assetId: string) {
  return `No image has the asset id ${assetId}.`;
}

function describeFailure(error: ImageMakerError) {
  switch (error._tag) {
    case "CannotMakeImages":
      return cannotMakeImages;
    case "MissingImage":
      return missingImage(error.assetId);
    case "UnsupportedAsset":
      return "The image couldn't be saved.";
    case "ImageGenerationError":
      return error.detail ? `${failures[error.reason]} ${error.detail}` : failures[error.reason];
  }
}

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
    "Make one image from a detailed description with the user's image model, and save it to the user's images under name. To edit images or draw on them, pass their asset ids as references. You and the user see the result. Returns assetId; embed the image in documents as ![name](asset:assetId).",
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
  const imageMaker = yield* ImageMaker;
  const settings = yield* Settings;

  return ImageToolkit.of({
    ViewImage: ({ assetId }) =>
      Effect.flatMap(assets.readRendition(assetId, seenSize), (image) =>
        image ? Effect.succeed({ assetId, image }) : Effect.fail(missingImage(assetId)),
      ),
    GenerateImage: ({ name, prompt, references = [] }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const head = yield* chatStore.findHead(chatId);
        const choice = (yield* settings.get(imageModel)) ?? head?.choice;
        if (!head?.lastMessageId || !choice) return yield* Effect.fail(cannotMakeImages);
        const data = yield* imageMaker
          .make({
            choice,
            prompt,
            references: references.map((assetId) => ({ assetId })),
            origin: { chatId, messageId: head.lastMessageId },
          })
          .pipe(Effect.mapError(describeFailure));
        const assetId = yield* assets.add(data, name).pipe(Effect.mapError(describeFailure));
        const image = yield* assets.readRendition(assetId, seenSize);
        return image ? { assetId, image } : { assetId };
      }),
  });
});

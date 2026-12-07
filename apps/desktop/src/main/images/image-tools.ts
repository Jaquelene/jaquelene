import type { ImageGenerationErrorReason } from "@jaquelene/image-generation";
import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { imageModel } from "#bridge/images.ts";
import { toolInputs } from "#bridge/steps.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { ImageMaker, type ImageMakerError } from "#main/images/image-maker.ts";
import { seenSize } from "#main/images/model-images.ts";
import { Settings } from "#main/settings/settings.ts";
import { modelParts } from "#main/tools/model-output.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const cannotMakeImages =
  "The model can't make images. Tell the user to choose an image model in Settings → Image generation.";

const failures: Record<ImageGenerationErrorReason, string> = {
  Setup: "The model's provider isn't set up to make images.",
  UsageLimit: "The provider's image limit or credits ran out.",
  RateLimited: "Too many images were requested. Wait a moment before trying again.",
  Blocked: "The provider blocked this image.",
  Unavailable: "Image generation is unavailable right now.",
  Failed: "The image couldn't be made.",
};

function missingImage(id: string) {
  return `No image has the id ${id}.`;
}

function describeFailure(error: ImageMakerError) {
  switch (error._tag) {
    case "CannotMakeImages":
      return cannotMakeImages;
    case "MissingImage":
      return missingImage(error.imageId);
    case "UnsupportedImage":
      return "The image couldn't be saved.";
    case "ImageGenerationError":
      return error.detail ? `${failures[error.reason]} ${error.detail}` : failures[error.reason];
  }
}

const MadeImage = Schema.Struct({
  id: Schema.String,
  image: Schema.optionalKey(Schema.Uint8ArrayFromBase64),
});

const GenerateImage = Tool.make("GenerateImage", {
  description:
    "Make one image from a detailed description with the user's image model, and save it to the user's files under name. To edit images or draw on them, pass their ids as references. Pass aspectRatio when the image needs a shape; it defaults to the model's choice. You and the user see the result. Returns the new image's id; embed it in documents as ![name](file:id).",
  parameters: Schema.Struct(toolInputs.GenerateImage),
  success: MadeImage,
  toModelOutput: ({ id, image }) => modelParts({ id }, image),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
});

export const ImageToolkit = Toolkit.make(GenerateImage);

export const makeImageToolHandlers = Effect.gen(function* () {
  const imageStore = yield* ImageStore;
  const chatStore = yield* ChatStore;
  const imageMaker = yield* ImageMaker;
  const settings = yield* Settings;

  return ImageToolkit.of({
    GenerateImage: ({ name, prompt, references = [], aspectRatio }) =>
      Effect.gen(function* () {
        const { chatId } = yield* ToolCaller;
        const head = yield* chatStore.findHead(chatId);
        const choice = (yield* settings.get(imageModel)) ?? head?.choice;
        if (!head?.lastMessageId || !choice) return yield* Effect.fail(cannotMakeImages);
        const id = yield* imageMaker
          .make({
            choice,
            name,
            prompt,
            references,
            aspectRatio,
            origin: { chatId, messageId: head.lastMessageId },
          })
          .pipe(Effect.mapError(describeFailure));
        const image = yield* imageStore.readRendition(id, seenSize);
        return image ? { id, image } : { id };
      }),
  });
});

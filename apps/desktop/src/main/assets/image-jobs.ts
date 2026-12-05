import { randomUUID } from "node:crypto";
import { Context, Effect, Fiber, Layer, Stream, SubscriptionRef } from "effect";
import {
  type ImageFailureReason,
  type ImageJob,
  ImageNotMade,
  type ImageRequest,
  type NamedAsset,
} from "#bridge/assets.ts";
import { ImageMaker, type ImageMakerError } from "#main/assets/image-maker.ts";

const nameWords = 6;

function nameFrom(prompt: string) {
  const words = prompt.trim().split(/\s+/).slice(0, nameWords).join(" ");
  const name = words.replace(/[\s,.;:!?-]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function reasonOf(error: ImageMakerError): ImageFailureReason {
  return error._tag === "ImageGenerationError" ? error.reason : error._tag;
}

export class ImageJobs extends Context.Service<
  ImageJobs,
  {
    readonly changes: Stream.Stream<ReadonlyArray<ImageJob>>;
    readonly generate: (request: ImageRequest) => Effect.Effect<NamedAsset, ImageNotMade>;
  }
>()("@jaquelene/desktop/ImageJobs") {
  static readonly layer = Layer.effect(ImageJobs)(
    Effect.gen(function* () {
      const imageMaker = yield* ImageMaker;
      const scope = yield* Effect.scope;
      const jobs = yield* SubscriptionRef.make<ReadonlyArray<ImageJob>>([]);

      return ImageJobs.of({
        changes: SubscriptionRef.changes(jobs),
        generate: Effect.fnUntraced(function* ({ choice, prompt, references }) {
          const job = { id: randomUUID(), name: nameFrom(prompt) };
          yield* SubscriptionRef.update(jobs, (current) => [job, ...current]);
          const making = yield* Effect.forkIn(
            imageMaker
              .make({
                choice,
                name: job.name,
                prompt,
                references,
                origin: { chatId: null, messageId: null },
              })
              .pipe(
                Effect.ensuring(
                  SubscriptionRef.update(jobs, (current) =>
                    current.filter(({ id }) => id !== job.id),
                  ),
                ),
              ),
            scope,
          );
          const id = yield* Fiber.join(making).pipe(
            Effect.mapError(
              (error) => new ImageNotMade({ name: job.name, reason: reasonOf(error) }),
            ),
          );
          return { id, name: job.name };
        }),
      });
    }),
  );
}

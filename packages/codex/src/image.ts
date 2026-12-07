import { rm, rmdir } from "node:fs/promises";
import { dirname } from "node:path";
import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { CodexError, fromTurnError } from "./error.ts";
import { closeThread, interruptTurn, startThread, startTurn, threadEvents } from "./threads.ts";

export interface ImageRequest {
  readonly model: string;
  readonly prompt: string;
  readonly references?: ReadonlyArray<string>;
  readonly aspectRatio?: string;
}

export type ImageEvent =
  | { readonly _tag: "Started" }
  | { readonly _tag: "Generated"; readonly data: Uint8Array };

const instructions =
  "Make exactly one image with your image generation tool, following the user's request and drawing on any images they attach. Don't write a reply, ask questions or use any other tool.";

const config = { web_search: "disabled", "features.image_generation": true };

function removeSaved(path: string | undefined) {
  if (!path) return Effect.void;
  return Effect.promise(() =>
    rm(path, { force: true })
      .then(() => rmdir(dirname(path)))
      .catch(() => {}),
  );
}

function toStep(event: ServerEvent): Effect.Effect<ImageEvent | null, CodexError> {
  switch (event._tag) {
    case "item/started":
      return Effect.succeed(event.item.type === "imageGeneration" ? { _tag: "Started" } : null);
    case "item/completed": {
      const { item } = event;
      if (item.type !== "imageGeneration") return Effect.succeed(null);
      if (item.failure?.type === "usageLimitExceeded") {
        return Effect.fail(new CodexError({ reason: "UsageLimit" }));
      }
      if (!item.result) {
        return Effect.fail(
          new CodexError({ reason: "Failed", detail: "Codex returned no image." }),
        );
      }
      const data = Buffer.from(item.result, "base64");
      return Effect.as(removeSaved(item.savedPath), { _tag: "Generated", data });
    }
    case "error":
      return event.willRetry ? Effect.succeed(null) : Effect.fail(fromTurnError(event.error));
    case "turn/completed": {
      const { error } = event.turn;
      return Effect.fail(
        error
          ? fromTurnError(error)
          : new CodexError({ reason: "Failed", detail: "Codex made no image." }),
      );
    }
    case "Closed":
      return Effect.fail(new CodexError({ reason: "Stopped" }));
    default:
      return Effect.succeed(null);
  }
}

export function generateImage(
  connection: Connection,
  { model, prompt, references, aspectRatio }: ImageRequest,
): Stream.Stream<ImageEvent, CodexError> {
  return Stream.unwrap(
    Effect.gen(function* () {
      const subscription = yield* connection.subscribe;
      const threadId = yield* startThread(connection, { model, instructions, config }, false);
      let turnId: string | undefined;

      yield* Effect.addFinalizer(() =>
        Effect.andThen(
          turnId ? interruptTurn(connection, threadId, turnId) : Effect.void,
          closeThread(connection, threadId),
        ),
      );

      turnId = yield* startTurn(connection, threadId, {
        model,
        text: aspectRatio ? `${prompt}\n\nAspect ratio: ${aspectRatio}.` : prompt,
        images: references,
      });

      return threadEvents(subscription, threadId).pipe(
        Stream.mapEffect(toStep),
        Stream.filter((step) => step !== null),
        Stream.takeUntil((step) => step._tag === "Generated"),
      );
    }),
  );
}

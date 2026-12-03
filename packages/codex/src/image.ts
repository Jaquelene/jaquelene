import { rm, rmdir } from "node:fs/promises";
import { dirname } from "node:path";
import { Effect, Stream } from "effect";
import type { Connection, ServerEvent } from "./connection.ts";
import { CodexError, fromTurnError } from "./error.ts";

export interface ImageRequest {
  readonly model: string;
  readonly prompt: string;
}

export type ImageEvent =
  | { readonly _tag: "Started" }
  | { readonly _tag: "Generated"; readonly data: Uint8Array };

const instructions =
  "Make exactly one image with your image generation tool, following the user's request. Don't write a reply, ask questions or use any other tool.";

async function removeSavedFile(path: string) {
  await rm(path, { force: true });
  await rmdir(dirname(path));
}

function removeSaved(path: string | undefined) {
  return path ? Effect.promise(() => removeSavedFile(path).catch(() => {})) : Effect.void;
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
      const { status, error } = event.turn;
      if (status !== "completed" && error) return Effect.fail(fromTurnError(error));
      return Effect.fail(new CodexError({ reason: "Failed", detail: "Codex made no image." }));
    }
    case "Closed":
      return Effect.fail(new CodexError({ reason: "Stopped" }));
    default:
      return Effect.succeed(null);
  }
}

export function generateImage(
  connection: Connection,
  { model, prompt }: ImageRequest,
): Stream.Stream<ImageEvent, CodexError> {
  return Stream.unwrap(
    Effect.gen(function* () {
      const subscription = yield* connection.subscribe;
      const { thread } = yield* connection.request("thread/start", {
        model,
        cwd: connection.cwd,
        sandbox: "read-only",
        approvalPolicy: "never",
        baseInstructions: instructions,
        config: { web_search: "disabled", "features.image_generation": true },
        ephemeral: true,
      });
      const threadId = thread.id;
      let turnId: string | undefined;

      yield* Effect.addFinalizer(() =>
        Effect.andThen(
          turnId
            ? Effect.ignore(connection.request("turn/interrupt", { threadId, turnId }))
            : Effect.void,
          Effect.ignore(connection.request("thread/unsubscribe", { threadId })),
        ),
      );

      const { turn } = yield* connection.request("turn/start", {
        threadId,
        input: [{ type: "text", text: prompt, text_elements: [] }],
        model,
      });
      turnId = turn.id;

      return Stream.fromSubscription(subscription).pipe(
        Stream.filter((event) => event._tag === "Closed" || event.threadId === threadId),
        Stream.mapEffect(toStep),
        Stream.filter((step) => step !== null),
        Stream.takeUntil((step) => step._tag === "Generated"),
      );
    }),
  );
}

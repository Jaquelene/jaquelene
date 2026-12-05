import { openRouterModel } from "@jaquelene/api-harness/openrouter";
import { ImageGenerationError } from "@jaquelene/image-generation";
import { makeOpenRouterImageGenerator } from "@jaquelene/image-generation/openrouter";
import type { RequestError, RequestErrorReason } from "@jaquelene/openrouter/error";
import { Effect } from "effect";
import { providerNames } from "#bridge/providers.ts";
import { makeApiProvider } from "#main/providers/api-provider.ts";
import {
  makeReplyError,
  ReplyError,
  type ReplyFailure,
  sharedFailures,
} from "#main/providers/chat-provider.ts";
import { makeOpenRouterModels } from "#main/providers/openrouter/models.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";

const failures: Record<RequestErrorReason, ReplyFailure> = {
  InvalidKey: {
    reason: "setup",
    message: "OpenRouter doesn’t accept your key. Replace it in Settings › Providers.",
  },
  NoCredits: { reason: "limit", message: "Your OpenRouter account or key is out of credits." },
  RateLimited: sharedFailures.rateLimited,
  NoProvider: {
    reason: "setup",
    message: "No provider for this model is available with your privacy settings.",
  },
  Unavailable: sharedFailures.unavailable,
  TooLong: sharedFailures.tooLong,
  Blocked: sharedFailures.blocked,
  ConnectionFailed: { reason: "unavailable", message: "The connection to OpenRouter failed." },
  Failed: { reason: "other", message: "OpenRouter couldn’t finish this reply." },
};

const reasonsWithDetail: ReadonlySet<RequestErrorReason> = new Set([
  "NoProvider",
  "Blocked",
  "Failed",
]);

function toReplyError({ reason, detail }: RequestError) {
  return makeReplyError(
    failures[reason],
    providerNames.openrouter,
    reasonsWithDetail.has(reason) ? detail : undefined,
  );
}

export const makeOpenRouterProvider = Effect.gen(function* () {
  const openRouter = yield* OpenRouter;

  const requireAccount = openRouter.account.pipe(
    Effect.mapError(
      () => new ReplyError({ reason: "setup", message: "Couldn’t read your OpenRouter key." }),
    ),
    Effect.flatMap((account) =>
      account
        ? Effect.succeed(account)
        : new ReplyError({
            reason: "setup",
            message: "Connect OpenRouter in Settings › Providers to chat.",
          }),
    ),
  );

  const images = yield* makeOpenRouterImageGenerator(
    openRouter.account.pipe(
      Effect.orElseSucceed(() => null),
      Effect.flatMap((account) =>
        account ? Effect.succeed(account) : new ImageGenerationError({ reason: "Setup" }),
      ),
    ),
  );

  return yield* makeApiProvider({
    id: "openrouter",
    models: yield* makeOpenRouterModels,
    images,
    connect: Effect.map(requireAccount, openRouterModel),
    toReplyError,
  });
});

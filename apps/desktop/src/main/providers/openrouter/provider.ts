import { ImageGenerationError } from "@jaquelene/image-generation";
import { makeOpenRouterImageGenerator } from "@jaquelene/image-generation/openrouter";
import { type ChatChunk, streamChat } from "@jaquelene/openrouter/chat";
import type { RequestError, RequestErrorReason } from "@jaquelene/openrouter/error";
import { Effect, Option, Stream } from "effect";
import { HttpClient } from "effect/http";
import { providerNames } from "#bridge/providers.ts";
import {
  type ApiProvider,
  type ApiReplyEvent,
  makeReplyError,
  ReplyError,
  type ReplyFailure,
  type RequestMessage,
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
    "OpenRouter",
    reasonsWithDetail.has(reason) ? detail : undefined,
  );
}

function withoutImages(message: RequestMessage): RequestMessage {
  return message.role === "tool" || message.role === "user" ? { ...message, images: [] } : message;
}

function toReplyEvents<E, R>(chunks: Stream.Stream<ChatChunk, E, R>) {
  return Stream.suspend(() => {
    let isServed = false;
    return Stream.flatMap(chunks, (chunk) => {
      const { text, thinking, toolCalls, upstreamProvider, generationId, usage } = chunk;
      const events: ApiReplyEvent[] = [];
      if (!isServed && (upstreamProvider || generationId)) {
        isServed = true;
        events.push({ _tag: "Served", upstreamProvider, generationId });
      }
      if (thinking) events.push({ _tag: "Thinking", text: thinking });
      if (text) events.push({ _tag: "Text", text });
      for (const call of toolCalls) events.push({ _tag: "ToolCall", call });
      if (usage) events.push({ _tag: "Usage", usage });
      return Stream.fromIterable(events);
    });
  });
}

export const makeOpenRouterProvider = Effect.gen(function* () {
  const http = yield* HttpClient.HttpClient;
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

  const models = yield* makeOpenRouterModels;

  const seesImages = (model: string) =>
    Effect.map(
      Stream.runHead(models),
      Option.exists(
        (state) =>
          state._tag === "Ready" &&
          state.models.some(
            ({ id, capabilities }) => id === model && capabilities.includes("vision"),
          ),
      ),
    );

  const provider: ApiProvider = {
    name: providerNames.openrouter,
    kind: "api",
    models,
    images,
    reply: ({ chatId, model, effort, messages, tools }) =>
      Stream.fromEffect(Effect.all([requireAccount, seesImages(model)])).pipe(
        Stream.flatMap(([account, canSee]) =>
          streamChat({
            ...account,
            model,
            effort,
            messages: canSee ? messages : messages.map(withoutImages),
            tools: tools ?? [],
            sessionId: chatId,
          }).pipe(Stream.mapError(toReplyError), toReplyEvents),
        ),
        Stream.provideService(HttpClient.HttpClient, http),
      ),
  };
  return provider;
});

import {
  type ChatChunk,
  type ChatError,
  type ChatErrorReason,
  streamChat,
} from "@jaquelene/openrouter/chat";
import { Effect, Stream } from "effect";
import { HttpClient } from "effect/http";
import { type ChatProvider, ReplyError, type ReplyEvent } from "#main/providers/chat-provider.ts";
import { makeOpenRouterModels } from "#main/providers/openrouter/models.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";

const errorMessages: Record<ChatErrorReason, string> = {
  InvalidKey: "OpenRouter doesn’t accept your key. Replace it in Settings › Providers.",
  NoCredits: "Your OpenRouter account or key is out of credits.",
  RateLimited: "You’ve sent too many messages. Wait a moment, then try again.",
  NoProvider: "No provider for this model is available with your privacy settings.",
  Unavailable: "This model is unavailable right now. Try again or choose another one.",
  TooLong: "This campaign is too long for this model. Choose one with a larger context size.",
  Blocked: "This message or reply was blocked.",
  ConnectionFailed: "The connection to OpenRouter failed.",
  Failed: "OpenRouter couldn’t finish this reply.",
};

const reasonsWithDetail: ReadonlySet<ChatErrorReason> = new Set([
  "NoProvider",
  "Blocked",
  "Failed",
]);

function toReplyError({ reason, detail }: ChatError) {
  const message = errorMessages[reason];
  return new ReplyError({
    message:
      detail && reasonsWithDetail.has(reason) ? `${message} OpenRouter says: ${detail}` : message,
  });
}

function toReplyEvents<E, R>(chunks: Stream.Stream<ChatChunk, E, R>) {
  return Stream.suspend(() => {
    let isServed = false;
    return Stream.flatMap(chunks, (chunk) => {
      const { text, thinking, toolCalls, upstreamProvider, generationId, usage } = chunk;
      const events: ReplyEvent[] = [];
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
    Effect.mapError(() => new ReplyError({ message: "Couldn’t read your OpenRouter key." })),
    Effect.flatMap((account) =>
      account
        ? Effect.succeed(account)
        : new ReplyError({ message: "Connect OpenRouter in Settings › Providers to chat." }),
    ),
  );

  const provider: ChatProvider = {
    name: "OpenRouter",
    models: yield* makeOpenRouterModels,
    reply: ({ chatId, model, effort, messages, tools }) =>
      Stream.fromEffect(requireAccount).pipe(
        Stream.flatMap((account) =>
          streamChat({
            ...account,
            model,
            effort,
            messages,
            tools: tools?.definitions ?? [],
            sessionId: chatId,
          }).pipe(Stream.mapError(toReplyError), toReplyEvents),
        ),
        Stream.provideService(HttpClient.HttpClient, http),
      ),
  };
  return provider;
});

import { type Model, type ModelMessage, streamChat, ToolServerError } from "@jaquelene/api-harness";
import type { ImageGenerator } from "@jaquelene/image-generation";
import { Effect, Option, Stream } from "effect";
import { HttpClient } from "effect/http";
import { type ModelsState, type ProviderId, providerNames } from "#bridge/providers.ts";
import {
  type ChatProvider,
  makeReplyError,
  type ReplyError,
  type ReplyFailure,
} from "#main/providers/chat-provider.ts";
import { toHarnessRequest, toReplyEvents } from "#main/providers/harness-reply.ts";
import { countInputCharacters, recordUsage, usageTarget } from "#main/providers/record-usage.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const toolServerFailure: ReplyFailure = {
  reason: "other",
  message: "The model couldn’t reach Jaquelene’s tools.",
};

export interface ApiHarness<E> {
  readonly id: ProviderId;
  readonly models: Stream.Stream<ModelsState>;
  readonly images?: ImageGenerator;
  readonly connect: Effect.Effect<Model<E, HttpClient.HttpClient>, ReplyError>;
  readonly toReplyError: (error: E) => ReplyError;
}

function withoutImages(message: ModelMessage): ModelMessage {
  return message.role === "tool" || message.role === "user" ? { ...message, images: [] } : message;
}

export const makeApiProvider = <E>(api: ApiHarness<E>) =>
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    const usageStore = yield* UsageStore;

    const seesImages = (model: string) =>
      Effect.map(
        Stream.runHead(api.models),
        Option.exists(
          (state) =>
            state._tag === "Ready" &&
            state.models.some(
              ({ id, capabilities }) => id === model && capabilities.includes("vision"),
            ),
        ),
      );

    const provider: ChatProvider = {
      name: providerNames[api.id],
      models: api.models,
      images: api.images,
      reply: (request) =>
        Stream.unwrap(
          Effect.gen(function* () {
            const model = yield* api.connect;
            const canSee = yield* seesImages(request.model);
            const recorded: Model<ReplyError, HttpClient.HttpClient> = (call) => {
              const sent = canSee ? call : { ...call, messages: call.messages.map(withoutImages) };
              return recordUsage(
                usageStore,
                usageTarget(api.id, request, countInputCharacters(sent)),
                model(sent).pipe(Stream.mapError(api.toReplyError)),
              );
            };
            return streamChat(recorded, toHarnessRequest(request)).pipe(
              Stream.mapError((error) =>
                error instanceof ToolServerError
                  ? makeReplyError(toolServerFailure, "The tool server", error.detail)
                  : error,
              ),
              Stream.map(toReplyEvents),
              Stream.flattenIterable,
            );
          }),
        ).pipe(Stream.provideService(HttpClient.HttpClient, http)),
    };
    return provider;
  });

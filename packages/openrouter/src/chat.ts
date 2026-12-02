import { Data, Effect, Option, Schema, Stream } from "effect";
import { Sse } from "effect/encoding";
import { HttpClientRequest, HttpClientResponse } from "effect/http";
import type { Account } from "./account.ts";
import type { Effort } from "./effort.ts";
import { optional } from "./optional.ts";
import { send } from "./request.ts";
import { ApiUsage, readUsage } from "./usage.ts";

export type ChatErrorReason =
  | "InvalidKey"
  | "NoCredits"
  | "RateLimited"
  | "NoProvider"
  | "Unavailable"
  | "TooLong"
  | "Blocked"
  | "ConnectionFailed"
  | "Failed";

export class ChatError extends Data.TaggedError("ChatError")<{
  readonly reason: ChatErrorReason;
  readonly detail?: string;
}> {}

const reasonsByType: Partial<Record<string, ChatErrorReason>> = {
  authentication: "InvalidKey",
  payment_required: "NoCredits",
  rate_limit_exceeded: "RateLimited",
  not_found: "NoProvider",
  provider_overloaded: "Unavailable",
  provider_unavailable: "Unavailable",
  timeout: "Unavailable",
  context_length_exceeded: "TooLong",
  payload_too_large: "TooLong",
  permission_denied: "Blocked",
  content_policy_violation: "Blocked",
  refusal: "Blocked",
};

const reasonsByStatus: Partial<Record<string, ChatErrorReason>> = {
  401: "InvalidKey",
  402: "NoCredits",
  403: "Blocked",
  404: "NoProvider",
  413: "TooLong",
  429: "RateLimited",
  502: "Unavailable",
  503: "NoProvider",
  504: "Unavailable",
};

const ApiError = Schema.Struct({
  code: Schema.Union([Schema.Number, Schema.String]),
  message: Schema.String,
  metadata: optional(Schema.Struct({ error_type: optional(Schema.String) })),
});

const ErrorResponse = Schema.Struct({ error: ApiError });

const Delta = Schema.Struct({
  content: optional(Schema.String),
  reasoning: optional(Schema.String),
  reasoning_details: optional(
    Schema.Array(
      Schema.Struct({ text: optional(Schema.String), summary: optional(Schema.String) }),
    ),
  ),
});

function readThinking({ reasoning, reasoning_details }: typeof Delta.Type) {
  return (
    reasoning ?? reasoning_details?.map(({ text, summary }) => text ?? summary ?? "").join("") ?? ""
  );
}

const Chunk = Schema.fromJsonString(
  Schema.Struct({
    id: optional(Schema.String),
    provider: optional(Schema.String),
    choices: optional(
      Schema.Array(
        Schema.Struct({
          delta: optional(Delta),
          finish_reason: optional(Schema.String),
        }),
      ),
    ),
    usage: optional(ApiUsage),
    error: optional(ApiError),
  }),
);

function toChatError({ code, message, metadata }: typeof ApiError.Type) {
  return new ChatError({
    reason: reasonsByType[metadata?.error_type ?? ""] ?? reasonsByStatus[code] ?? "Failed",
    detail: message,
  });
}

const failWithResponse = Effect.fnUntraced(function* (
  response: HttpClientResponse.HttpClientResponse,
) {
  const body = yield* Effect.option(HttpClientResponse.schemaBodyJson(ErrorResponse)(response));
  return yield* Option.match(body, {
    onNone: () => new ChatError({ reason: reasonsByStatus[response.status] ?? "Failed" }),
    onSome: ({ error }) => toChatError(error),
  });
});

const reasonsByFinish: Partial<Record<string, ChatErrorReason>> = {
  content_filter: "Blocked",
  error: "Failed",
};

export interface ChatRequest extends Account {
  readonly model: string;
  readonly messages: ReadonlyArray<{ role: "system" | "user" | "assistant"; content: string }>;
  readonly effort: Effort | null;
  readonly sessionId: string;
}

const openStream = Effect.fnUntraced(function* (request: ChatRequest) {
  const response = yield* send(
    HttpClientRequest.post("/chat/completions").pipe(
      HttpClientRequest.bodyJsonUnsafe({
        model: request.model,
        messages: request.messages,
        session_id: request.sessionId,
        ...(request.effort && { reasoning: { effort: request.effort } }),
        stream: true,
        plugins: [{ id: "context-compression", enabled: false }],
        provider: {
          data_collection: "deny",
          ...(request.zeroDataRetention && { zdr: true }),
        },
      }),
    ),
    request.key,
  );
  return response.status === 200 ? response.stream : yield* failWithResponse(response);
});

const readChunk = Effect.fnUntraced(function* (data: string) {
  const chunk = yield* Schema.decodeUnknownEffect(Chunk)(data);
  if (chunk.error) return yield* toChatError(chunk.error);

  const choice = chunk.choices?.[0];
  return {
    text: choice?.delta?.content ?? "",
    thinking: choice?.delta ? readThinking(choice.delta) : "",
    finishReason: choice?.finish_reason ?? null,
    generationId: chunk.id ?? null,
    upstreamProvider: chunk.provider ?? null,
    usage: chunk.usage ? readUsage(chunk.usage) : null,
  };
});

export type ChatChunk = Effect.Success<ReturnType<typeof readChunk>>;

export function streamChat(request: ChatRequest) {
  return Stream.suspend(() => {
    let finishReason: string | null = null;
    const checkFinish = Effect.suspend(() => {
      const reason = finishReason ? reasonsByFinish[finishReason] : "ConnectionFailed";
      return reason ? new ChatError({ reason }) : Effect.void;
    });

    return Stream.unwrap(openStream(request)).pipe(
      Stream.decodeText,
      Stream.pipeThroughChannel(Sse.decode()),
      Stream.filter(({ data }) => data !== "[DONE]"),
      Stream.mapEffect(({ data }) => readChunk(data)),
      Stream.tap((chunk) =>
        Effect.sync(() => {
          finishReason ||= chunk.finishReason;
        }),
      ),
      Stream.concat(Stream.fromEffectDrain(checkFinish)),
      Stream.mapError((error) => {
        if (error._tag === "ChatError") return error;
        return new ChatError({
          reason: error._tag === "HttpClientError" ? "ConnectionFailed" : "Failed",
        });
      }),
    );
  });
}

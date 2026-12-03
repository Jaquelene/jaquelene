import { Data, Effect, Option, Schema } from "effect";
import { HttpClientResponse } from "effect/http";
import { optional } from "./optional.ts";

export type RequestErrorReason =
  | "InvalidKey"
  | "NoCredits"
  | "RateLimited"
  | "NoProvider"
  | "Unavailable"
  | "TooLong"
  | "Blocked"
  | "ConnectionFailed"
  | "Failed";

export class RequestError extends Data.TaggedError("RequestError")<{
  readonly reason: RequestErrorReason;
  readonly detail?: string;
}> {}

const reasonsByType: Partial<Record<string, RequestErrorReason>> = {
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

const reasonsByStatus: Partial<Record<string, RequestErrorReason>> = {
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

export const ApiError = Schema.Struct({
  code: Schema.Union([Schema.Number, Schema.String]),
  message: Schema.String,
  metadata: optional(Schema.Struct({ error_type: optional(Schema.String) })),
});

const ErrorResponse = Schema.Struct({ error: ApiError });

export function toRequestError({ code, message, metadata }: typeof ApiError.Type) {
  return new RequestError({
    reason: reasonsByType[metadata?.error_type ?? ""] ?? reasonsByStatus[code] ?? "Failed",
    detail: message,
  });
}

export const failWithResponse = Effect.fnUntraced(function* (
  response: HttpClientResponse.HttpClientResponse,
) {
  const body = yield* Effect.option(HttpClientResponse.schemaBodyJson(ErrorResponse)(response));
  return yield* Option.match(body, {
    onNone: () => new RequestError({ reason: reasonsByStatus[response.status] ?? "Failed" }),
    onSome: ({ error }) => toRequestError(error),
  });
});

export function asRequestError(error: { readonly _tag: string }) {
  if (error instanceof RequestError) return error;
  return new RequestError({
    reason: error._tag === "HttpClientError" ? "ConnectionFailed" : "Failed",
  });
}

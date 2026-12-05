import type { ImageGenerator } from "@jaquelene/image-generation";
import { Cause, Context, Data, Effect, Exit, Option, Stream } from "effect";
import type {
  ModelChoice,
  ModelsState,
  ProviderId,
  ProviderKind,
  providerKinds,
} from "#bridge/providers.ts";
import type { FailureReason, UsageKind } from "#bridge/usage.ts";
import type { Usage } from "#main/usage/usage-store.ts";

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}

export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly parameters: unknown;
}

export interface ToolServer {
  readonly url: string;
  readonly headersFor: (chatId: string) => Readonly<Record<string, string>>;
}

export type RequestMessage =
  | { readonly role: "system"; readonly content: string }
  | { readonly role: "user"; readonly content: string; readonly images?: ReadonlyArray<string> }
  | {
      readonly role: "assistant";
      readonly content: string;
      readonly toolCalls?: ReadonlyArray<ToolCall>;
    }
  | {
      readonly role: "tool";
      readonly toolCallId: string;
      readonly content: string;
      readonly images?: ReadonlyArray<string>;
    };

export interface ReplyRequest extends Pick<ModelChoice, "model" | "effort"> {
  readonly purpose: Exclude<UsageKind, "image">;
  readonly chatId: string;
  readonly messageId: string;
  readonly messages: ReadonlyArray<RequestMessage>;
}

export interface ApiReplyRequest extends ReplyRequest {
  readonly tools?: ReadonlyArray<ToolDefinition>;
}

export interface HarnessReplyRequest extends ReplyRequest {
  readonly toolServer?: ToolServer;
  readonly session?: { readonly seed: Effect.Effect<ReadonlyArray<RequestMessage>> };
}

export type WritingEvent = { readonly _tag: "Text" | "Thinking"; readonly text: string };
type UsageEvent = { readonly _tag: "Usage"; readonly usage: Usage };

export type ApiReplyEvent =
  | WritingEvent
  | UsageEvent
  | { readonly _tag: "ToolCall"; readonly call: ToolCall }
  | {
      readonly _tag: "Served";
      readonly upstreamProvider: string | null;
      readonly generationId: string | null;
    };

export type HarnessReplyEvent =
  | WritingEvent
  | UsageEvent
  | { readonly _tag: "ToolStarted"; readonly call: ToolCall }
  | {
      readonly _tag: "ToolFinished";
      readonly call: ToolCall;
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    };

export type ReplyEvent = ApiReplyEvent | HarnessReplyEvent;

export interface ReplyFailure {
  readonly reason: FailureReason;
  readonly message: string;
}

export class ReplyError extends Data.TaggedError("ReplyError")<ReplyFailure> {}

export const sharedFailures = {
  rateLimited: {
    reason: "limit",
    message: "You’ve sent too many messages. Wait a moment, then try again.",
  },
  tooLong: {
    reason: "tooLong",
    message: "This campaign is too long for this model. Choose one with a larger context size.",
  },
  unavailable: {
    reason: "unavailable",
    message: "This model is unavailable right now. Try again or choose another one.",
  },
  blocked: { reason: "blocked", message: "This message or reply was blocked." },
} satisfies Record<string, ReplyFailure>;

export function makeReplyError(failure: ReplyFailure, source: string, detail?: string) {
  const message = detail ? `${failure.message} ${source} says: ${detail}` : failure.message;
  return new ReplyError({ ...failure, message });
}

const unexpectedError = new ReplyError({ reason: "other", message: "Something went wrong." });

export type ReplyResult =
  | { readonly status: "complete" | "stopped" }
  | { readonly status: "failed"; readonly error: ReplyError };

export function getReplyResult(exit: Exit.Exit<unknown, unknown>): ReplyResult {
  if (Exit.isSuccess(exit)) return { status: "complete" };
  if (Cause.hasInterruptsOnly(exit.cause)) return { status: "stopped" };
  const error = Cause.squash(exit.cause);
  return { status: "failed", error: error instanceof ReplyError ? error : unexpectedError };
}

interface ProviderBase {
  readonly name: string;
  readonly models: Stream.Stream<ModelsState>;
  readonly images?: ImageGenerator;
}

export interface ApiProvider extends ProviderBase {
  readonly kind: "api";
  readonly reply: (request: ApiReplyRequest) => Stream.Stream<ApiReplyEvent, ReplyError>;
}

export interface HarnessProvider extends ProviderBase {
  readonly kind: "harness";
  readonly reply: (request: HarnessReplyRequest) => Stream.Stream<HarnessReplyEvent, ReplyError>;
}

export type ChatProvider = ApiProvider | HarnessProvider;

type ProviderOfKind<Kind extends ProviderKind> = Kind extends "api" ? ApiProvider : HarnessProvider;

export class ChatProviders extends Context.Service<
  ChatProviders,
  { readonly [Id in ProviderId]: ProviderOfKind<(typeof providerKinds)[Id]> }
>()("@jaquelene/desktop/ChatProviders") {}

export function findModel(
  chatProviders: ChatProviders["Service"],
  { provider, model }: ModelChoice,
) {
  return Effect.map(Stream.runHead(chatProviders[provider].models), (state) => {
    const loaded = Option.getOrUndefined(state);
    return loaded?._tag === "Ready" ? loaded.models.find(({ id }) => id === model) : undefined;
  });
}

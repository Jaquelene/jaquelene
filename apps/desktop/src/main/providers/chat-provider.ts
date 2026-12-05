import type { Resume, Seed } from "@jaquelene/harness";
import type { ImageGenerator } from "@jaquelene/image-generation";
import { Cause, Context, Data, Effect, Exit, Option, Stream } from "effect";
import type { ModelChoice, ModelsState, ProviderId } from "#bridge/providers.ts";
import type { FailureReason, UsageKind } from "#bridge/usage.ts";
import type { ToolServer } from "#main/tools/tool-server.ts";
import type { Usage } from "#main/usage/usage-store.ts";

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}

export interface ReplyRequest extends Seed, Pick<ModelChoice, "model" | "effort"> {
  readonly purpose: Exclude<UsageKind, "image">;
  readonly chatId: string;
  readonly messageId: string;
  readonly toolServer?: ToolServer;
  readonly session?: { readonly seed: Effect.Effect<Seed>; readonly resume: Resume | null };
}

export type WritingEvent = { readonly _tag: "Text" | "Thinking"; readonly text: string };

export type ReplyEvent =
  | WritingEvent
  | { readonly _tag: "Usage"; readonly usage: Usage }
  | { readonly _tag: "ToolStarted"; readonly call: ToolCall }
  | {
      readonly _tag: "ToolFinished";
      readonly call: ToolCall;
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    }
  | { readonly _tag: "Saved"; readonly session: string }
  | { readonly _tag: "ContextWindow"; readonly tokens: number };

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

export interface ChatProvider {
  readonly name: string;
  readonly models: Stream.Stream<ModelsState>;
  readonly images?: ImageGenerator;
  readonly reply: (request: ReplyRequest) => Stream.Stream<ReplyEvent, ReplyError>;
  readonly forget?: (session: string) => Effect.Effect<void>;
}

export class ChatProviders extends Context.Service<
  ChatProviders,
  Readonly<Record<ProviderId, ChatProvider>>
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

import { Cause, Context, Data, Exit, type Stream } from "effect";
import type { ModelChoice, ModelsState, ProviderId } from "#bridge/providers.ts";
import type { FailureReason } from "#bridge/usage.ts";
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

export interface ToolSet {
  readonly definitions: ReadonlyArray<ToolDefinition>;
  readonly server: ToolServer;
}

export type RequestMessage =
  | { readonly role: "system" | "user"; readonly content: string }
  | {
      readonly role: "assistant";
      readonly content: string;
      readonly toolCalls?: ReadonlyArray<ToolCall>;
    }
  | { readonly role: "tool"; readonly toolCallId: string; readonly content: string };

export interface ReplyRequest extends Pick<ModelChoice, "model" | "effort"> {
  readonly chatId: string;
  readonly messageId: string;
  readonly messages: ReadonlyArray<RequestMessage>;
  readonly tools: ToolSet | null;
}

export type ReplyEvent =
  | { readonly _tag: "Text"; readonly text: string }
  | { readonly _tag: "Thinking"; readonly text: string }
  | { readonly _tag: "ToolCall"; readonly call: ToolCall }
  | { readonly _tag: "ToolUsed"; readonly call: ToolCall; readonly failed: boolean }
  | {
      readonly _tag: "Served";
      readonly upstreamProvider: string | null;
      readonly generationId: string | null;
    }
  | { readonly _tag: "Usage"; readonly usage: Usage };

export class ReplyError extends Data.TaggedError("ReplyError")<{
  readonly reason: FailureReason;
  readonly message: string;
}> {}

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
  readonly reply: (request: ReplyRequest) => Stream.Stream<ReplyEvent, ReplyError>;
}

export class ChatProviders extends Context.Service<
  ChatProviders,
  Readonly<Record<ProviderId, ChatProvider>>
>()("@jaquelene/desktop/ChatProviders") {}

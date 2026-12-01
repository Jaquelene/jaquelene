import { Context, Data, type Stream } from "effect";
import type { ModelChoice, ModelsState, ProviderId } from "#bridge/providers.ts";
import type { Usage } from "#main/usage/usage-store.ts";

export interface RequestMessage {
  readonly role: "system" | "user" | "assistant";
  readonly content: string;
}

export interface ReplyRequest extends Pick<ModelChoice, "model" | "effort"> {
  readonly chatId: string;
  readonly messageId: string;
  readonly messages: ReadonlyArray<RequestMessage>;
}

export interface ReplyChunk {
  readonly text: string;
  readonly thinking: string;
  readonly upstreamProvider: string | null;
  readonly generationId: string | null;
  readonly usage: Usage | null;
}

export class ReplyError extends Data.TaggedError("ReplyError")<{ readonly message: string }> {}

export interface ChatProvider {
  readonly name: string;
  readonly models: Stream.Stream<ModelsState>;
  readonly reply: (request: ReplyRequest) => Stream.Stream<ReplyChunk, ReplyError>;
}

export class ChatProviders extends Context.Service<
  ChatProviders,
  Readonly<Record<ProviderId, ChatProvider>>
>()("@jaquelene/desktop/ChatProviders") {}

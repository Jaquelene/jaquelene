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

export type ReplyEvent =
  | { readonly _tag: "Text"; readonly text: string }
  | { readonly _tag: "Thinking"; readonly text: string }
  | {
      readonly _tag: "Served";
      readonly upstreamProvider: string | null;
      readonly generationId: string | null;
    }
  | { readonly _tag: "Usage"; readonly usage: Usage };

export class ReplyError extends Data.TaggedError("ReplyError")<{ readonly message: string }> {}

export interface ChatProvider {
  readonly name: string;
  readonly models: Stream.Stream<ModelsState>;
  readonly reply: (request: ReplyRequest) => Stream.Stream<ReplyEvent, ReplyError>;
}

export class ChatProviders extends Context.Service<
  ChatProviders,
  Readonly<Record<ProviderId, ChatProvider>>
>()("@jaquelene/desktop/ChatProviders") {}

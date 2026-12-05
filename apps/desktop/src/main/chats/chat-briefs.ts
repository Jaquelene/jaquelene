import { Context, type Effect, type Stream } from "effect";
import type { ChatKind } from "#bridge/chats.ts";
import type { ModelChoice, ProviderId } from "#bridge/providers.ts";
import type { ToolStep } from "#bridge/steps.ts";
import type { ToolCall, ToolDefinition, ToolServer } from "#main/providers/chat-provider.ts";

export interface ToolResult {
  readonly output: string;
  readonly images: ReadonlyArray<string>;
  readonly value: unknown;
  readonly failed: boolean;
}

export interface ToolApprovals {
  readonly cancel: (chatId: string) => Effect.Effect<void>;
  readonly waiting: (chatId: string) => Stream.Stream<boolean>;
}

export interface ChatTools {
  readonly definitions: ReadonlyArray<ToolDefinition>;
  readonly server?: ToolServer;
  readonly run: (call: ToolCall, chatId: string) => Effect.Effect<ToolResult>;
  readonly describe: (call: ToolCall, startedAt: number) => ToolStep;
  readonly settle: (step: ToolStep, value: unknown, failed: boolean) => ToolStep;
  readonly approvals?: ToolApprovals;
}

export interface ChatBrief {
  readonly providers: ReadonlyArray<ProviderId>;
  readonly showsCompactionInReply: boolean;
  readonly instructions: string;
  readonly replaceLinks: (text: string) => string;
  readonly tools?: ChatTools;
}

export class ChatBriefs extends Context.Service<
  ChatBriefs,
  Record<ChatKind, (chatId: string, choice: ModelChoice) => Effect.Effect<ChatBrief>>
>()("@jaquelene/desktop/ChatBriefs") {}

import { Context, type Effect } from "effect";
import type { ChatKind } from "#bridge/chats.ts";
import type { StepStatus, ToolStep } from "#bridge/steps.ts";
import type { ToolCall, ToolSet } from "#main/providers/chat-provider.ts";

export type FinishedStatus = Exclude<StepStatus, "running">;

export interface ToolResult {
  readonly output: string;
  readonly status: FinishedStatus;
}

export interface ChatTools extends ToolSet {
  readonly run: (call: ToolCall, chatId: string) => Effect.Effect<ToolResult>;
  readonly describe: (call: ToolCall, startedAt: number) => ToolStep;
  readonly statusOf: (result: unknown, failed: boolean) => FinishedStatus;
  readonly cancel: (chatId: string) => Effect.Effect<void>;
}

export interface ChatContext {
  readonly background: string;
  readonly replaceLinks: (text: string) => string;
  readonly summaryPrompt?: string;
  readonly tools?: ChatTools;
}

export class ChatContexts extends Context.Service<
  ChatContexts,
  Record<ChatKind, (chatId: string) => Effect.Effect<ChatContext>>
>()("@jaquelene/desktop/ChatContexts") {}

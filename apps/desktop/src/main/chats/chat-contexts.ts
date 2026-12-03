import { Context, type Effect } from "effect";
import type { ChatKind } from "#bridge/chats.ts";
import type { ToolStep } from "#bridge/tool-steps.ts";
import type { ToolCall, ToolDefinition } from "#main/providers/chat-provider.ts";

export interface ToolResult {
  readonly output: string;
  readonly step: ToolStep;
}

export interface ChatTools {
  readonly definitions: ReadonlyArray<ToolDefinition>;
  readonly run: (call: ToolCall) => Effect.Effect<ToolResult>;
}

export interface ChatContext {
  readonly background: string;
  readonly replaceLinks: (text: string) => string;
  readonly tools?: ChatTools;
}

export class ChatContexts extends Context.Service<
  ChatContexts,
  Record<ChatKind, (chatId: string) => Effect.Effect<ChatContext>>
>()("@jaquelene/desktop/ChatContexts") {}

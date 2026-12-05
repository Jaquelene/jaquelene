import { Context, type Effect, type Stream } from "effect";
import type { ChatKind, ChatMessage } from "#bridge/chats.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { CompactedHistory } from "#main/compaction/compactor.ts";
import type { ToolServer } from "#main/tools/tool-server.ts";

export interface ToolApprovals {
  readonly cancel: (chatId: string) => Effect.Effect<void>;
  readonly waiting: (chatId: string) => Stream.Stream<boolean>;
}

export interface ChatTools {
  readonly server: ToolServer;
  readonly approvals?: ToolApprovals;
}

export interface ChatBrief {
  readonly showsCompactionInReply: boolean;
  readonly instructions: string;
  readonly replaceLinks: (text: string) => string;
  readonly tools?: ChatTools;
  readonly recall?: (
    history: ReadonlyArray<ChatMessage>,
    compacted: CompactedHistory,
  ) => Effect.Effect<string | null>;
}

export class ChatBriefs extends Context.Service<
  ChatBriefs,
  Record<ChatKind, (chatId: string, choice: ModelChoice) => Effect.Effect<ChatBrief>>
>()("@jaquelene/desktop/ChatBriefs") {}

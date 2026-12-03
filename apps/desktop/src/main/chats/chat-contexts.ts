import { Context, type Effect } from "effect";
import type { ChatKind } from "#bridge/chats.ts";

export interface ChatContext {
  readonly background: string;
  readonly replaceLinks: (text: string) => string;
}

export class ChatContexts extends Context.Service<
  ChatContexts,
  Record<ChatKind, (chatId: string) => Effect.Effect<ChatContext>>
>()("@jaquelene/desktop/ChatContexts") {}

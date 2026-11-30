import { Context, type Effect } from "effect";

export interface ChatContext {
  readonly background: string;
  readonly replaceLinks: (text: string) => string;
}

export class ChatContexts extends Context.Service<
  ChatContexts,
  { readonly get: (chatId: string) => Effect.Effect<ChatContext> }
>()("@jaquelene/desktop/ChatContexts") {}

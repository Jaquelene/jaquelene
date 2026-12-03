import { randomUUID } from "node:crypto";
import { Context, Effect, Layer } from "effect";
import type { AgentContext } from "#bridge/agent.ts";
import type { Chat, ChatBusy, ChatNotFound } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { AgentStore } from "#main/agent/agent-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

interface AgentMessage {
  readonly text: string;
  readonly choice: ModelChoice;
  readonly context: AgentContext | null;
}

export class Agent extends Context.Service<
  Agent,
  {
    readonly send: (
      chatId: string | null,
      message: AgentMessage,
    ) => Effect.Effect<string, ChatNotFound | ChatBusy>;
  }
>()("@jaquelene/desktop/Agent") {
  static readonly layer = Layer.effect(Agent)(
    Effect.gen(function* () {
      const agentStore = yield* AgentStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      const start = Effect.fnUntraced(function* (text: string) {
        const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
        const title = replaceLinks(text.trim().split("\n", 1)[0] ?? "");
        const chat: Chat = { id: randomUUID(), kind: "agent", title, choice: null };
        yield* chatStore.create(chat, []);
        yield* chats.refresh;
        return chat.id;
      });

      return Agent.of({
        send: Effect.fnUntraced(function* (chatId, { context, ...message }) {
          const id = chatId ?? (yield* start(message.text));
          if (context) yield* agentStore.share(id, context);
          yield* chats.send(id, message);
          return id;
        }),
      });
    }),
  );
}

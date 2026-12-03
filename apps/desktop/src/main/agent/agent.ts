import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Stream } from "effect";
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
    readonly threads: (context: AgentContext) => Stream.Stream<ReadonlyArray<Chat>>;
  }
>()("@jaquelene/desktop/Agent") {
  static readonly layer = Layer.effect(Agent)(
    Effect.gen(function* () {
      const agentStore = yield* AgentStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      const start = Effect.fnUntraced(function* (text: string, context: AgentContext | null) {
        const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
        const title = replaceLinks(text.trim().split("\n", 1)[0] ?? "");
        const chat: Chat = { id: randomUUID(), kind: "agent", title, choice: null };
        yield* chatStore.create(chat, []);
        if (context) yield* agentStore.share(chat.id, context);
        yield* chats.refresh;
        return chat.id;
      });

      return Agent.of({
        send: Effect.fnUntraced(function* (chatId, { context, ...message }) {
          if (chatId === null) {
            const id = yield* start(message.text, context);
            yield* chats.send(id, message);
            return id;
          }
          if (context) yield* agentStore.share(chatId, context);
          yield* chats.send(chatId, message);
          return chatId;
        }),
        threads: (context) =>
          chats
            .changes("agent")
            .pipe(
              Stream.mapEffect((list) =>
                Effect.map(agentStore.sharedWith(context), (ids) =>
                  list.filter(({ id }) => ids.has(id)),
                ),
              ),
            ),
      });
    }),
  );
}

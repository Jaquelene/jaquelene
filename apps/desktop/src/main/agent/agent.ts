import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Stream } from "effect";
import type { AgentAttachment } from "#bridge/agent.ts";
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
  readonly attachment: AgentAttachment | null;
}

export class Agent extends Context.Service<
  Agent,
  {
    readonly send: (
      chatId: string | null,
      message: AgentMessage,
    ) => Effect.Effect<string, ChatNotFound | ChatBusy>;
    readonly threads: (attachment: AgentAttachment) => Stream.Stream<ReadonlyArray<Chat>>;
  }
>()("@jaquelene/desktop/Agent") {
  static readonly layer = Layer.effect(Agent)(
    Effect.gen(function* () {
      const agentStore = yield* AgentStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      const start = Effect.fnUntraced(function* (text: string, attachment: AgentAttachment | null) {
        const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
        const title = replaceLinks(text.trim().split("\n", 1)[0] ?? "");
        const chat: Chat = {
          id: randomUUID(),
          kind: "agent",
          title,
          choice: null,
          updatedAt: Date.now(),
        };
        yield* chatStore.create(chat, [], []);
        if (attachment) yield* agentStore.attach(chat.id, attachment);
        yield* chats.refresh;
        return chat.id;
      });

      return Agent.of({
        send: Effect.fnUntraced(function* (chatId, { attachment, ...message }) {
          const id = chatId ?? (yield* start(message.text, attachment));
          if (chatId !== null && attachment) yield* agentStore.attach(chatId, attachment);
          yield* chats.send(id, message);
          return id;
        }),
        threads: (attachment) =>
          chats
            .changes("agent")
            .pipe(
              Stream.mapEffect((list) =>
                Effect.map(agentStore.chatIdsWith(attachment), (ids) =>
                  list.filter(({ id }) => ids.has(id)),
                ),
              ),
            ),
      });
    }),
  );
}

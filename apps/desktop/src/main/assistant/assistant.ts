import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Stream } from "effect";
import type { AssistantAttachment } from "#bridge/assistant.ts";
import type { Chat, ChatBusy, ChatNotFound } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { AssistantStore } from "#main/assistant/assistant-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

interface AssistantPrompt {
  readonly text: string;
  readonly choice: ModelChoice;
  readonly attachment: AssistantAttachment | null;
}

const imageChatTitle = "Image";

export class Assistant extends Context.Service<
  Assistant,
  {
    readonly send: (
      chatId: string | null,
      message: AssistantPrompt,
    ) => Effect.Effect<string, ChatNotFound | ChatBusy>;
    readonly threads: (attachment: AssistantAttachment) => Stream.Stream<ReadonlyArray<Chat>>;
  }
>()("@jaquelene/desktop/Assistant") {
  static readonly layer = Layer.effect(Assistant)(
    Effect.gen(function* () {
      const assistantStore = yield* AssistantStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      const start = Effect.fnUntraced(function* (
        text: string,
        attachment: AssistantAttachment | null,
      ) {
        const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
        const title = replaceLinks(text.trim().split("\n", 1)[0] ?? "") || imageChatTitle;
        const chat: Chat = {
          id: randomUUID(),
          kind: "assistant",
          title,
          choice: null,
          updatedAt: Date.now(),
          lastStatus: null,
          unread: false,
        };
        yield* chatStore.create(chat, [], []);
        if (attachment) yield* assistantStore.attach(chat.id, attachment);
        yield* chats.refresh;
        return chat.id;
      });

      return Assistant.of({
        send: Effect.fnUntraced(function* (chatId, { attachment, ...message }) {
          const id = chatId ?? (yield* start(message.text, attachment));
          if (chatId !== null && attachment) yield* assistantStore.attach(chatId, attachment);
          yield* chats.send(id, message);
          return id;
        }),
        threads: (attachment) =>
          chats
            .changes("assistant")
            .pipe(
              Stream.mapEffect((list) =>
                Effect.map(assistantStore.chatIdsWith(attachment), (ids) =>
                  list.filter(({ id }) => ids.has(id)),
                ),
              ),
            ),
      });
    }),
  );
}

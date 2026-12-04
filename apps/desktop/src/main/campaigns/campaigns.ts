import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Struct } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignSetup, CampaignSlot } from "#bridge/campaigns.ts";
import type { Chat, KnowledgeRole, KnowledgeSnapshot } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

const knowledgeSlots = {
  worldId: "world",
  pcId: "pc",
} satisfies Partial<Record<CampaignSlot, KnowledgeRole>>;

export class Campaigns extends Context.Service<
  Campaigns,
  { readonly start: (title: string, setup: CampaignSetup) => Effect.Effect<Chat> }
>()("@jaquelene/desktop/Campaigns") {
  static readonly layer = Layer.effect(Campaigns)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const campaignStore = yield* CampaignStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      const getChosen = Effect.fnUntraced(function* (id: string | null) {
        if (id === null) return null;
        const document = yield* documentStore.get(id);
        return document ?? (yield* Effect.die(new Error(`Document ${id} does not exist`)));
      });

      return Campaigns.of({
        start: Effect.fnUntraced(function* (title, setup) {
          const knowledge: KnowledgeSnapshot[] = [];
          for (const slot of Struct.keys(knowledgeSlots)) {
            const document = yield* getChosen(setup[slot]);
            if (document) {
              const { id, name, text } = document;
              knowledge.push({ documentId: id, role: knowledgeSlots[slot], name, text });
            }
          }
          const opening = yield* getChosen(setup.openingId);
          const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
          const openingText = replaceLinks(opening?.text ?? "").trim();
          const chat: Chat = {
            id: randomUUID(),
            kind: "campaign",
            title,
            choice: null,
            updatedAt: Date.now(),
          };
          const messages =
            openingText === ""
              ? []
              : [
                  createMessage({
                    role: "assistant",
                    status: "complete",
                    text: openingText,
                    knowledge,
                  }),
                ];
          yield* chatStore
            .create(chat, messages, messages.length === 0 ? knowledge : [])
            .pipe(
              Effect.andThen(campaignStore.create(chat.id, setup)),
              sql.withTransaction,
              runQuery,
            );
          yield* chats.refresh;
          return chat;
        }, Effect.uninterruptible),
      });
    }),
  );
}
